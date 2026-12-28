"use server";
import { revalidatePath } from "next/cache";
import type { PoolClient } from "pg";
import { withUser } from "@/lib/db";
import { actionSession, dbError, on, str, type ActionState } from "@/lib/admin/guard";
import { parseDuration, RADIO_KINDS, reanchor } from "@/lib/radio";
import { loadSettings } from "@/lib/radio-server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Slot = { id: string; duration: number };
const grid = async (db: PoolClient) =>
  (await db.query(`select id, duration_seconds duration from radio_tracks where active order by position, created_at`)).rows as Slot[];

/**
 * Modifie la grille sans couper l'antenne : la piste en cours continue au même
 * endroit (l'heure de début de la boucle est recalculée).
 */
async function changeGrid(userId: string, fn: (db: PoolClient) => Promise<void>) {
  await withUser(userId, async (db) => {
    const before = await grid(db);
    const s = await loadSettings(db);
    await fn(db);
    const after = await grid(db);
    const now = Date.now();
    const epoch = reanchor(before, after, s.epoch, now);
    await db.query("update radio_settings set epoch = to_timestamp($1::float8 / 1000), updated_by = $2, updated_at = now()", [epoch, userId]);
  });
  revalidatePath("/admin/radio");
}

export async function saveRadioSettingsAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("radio.manage");
  if ("error" in auth) return auth;
  const name = str(f, "name"), tagline = str(f, "tagline"), onAir = on(f, "onAir");
  if (!name) return { error: "Donnez un nom à la radio." };
  try {
    const started = await withUser(auth.session.userId, async (db) => {
      const s = await loadSettings(db);
      const tracks = await grid(db);
      if (onAir && !tracks.length) throw new Error("vide");
      // À l'ouverture de l'antenne, la grille démarre par sa première piste.
      await db.query(
        `update radio_settings set name = $1, tagline = $2, on_air = $3, epoch = case when $3 and not on_air then now() else epoch end,
         updated_by = $4, updated_at = now()`, [name, tagline, onAir, auth.session.userId]);
      return onAir && !s.onAir;
    });
    revalidatePath("/admin/radio"); revalidatePath("/radio");
    return { ok: true, message: started ? "La radio est à l'antenne." : onAir ? "Réglages enregistrés." : "Réglages enregistrés. La radio est hors antenne." };
  } catch (e) {
    if (e instanceof Error && e.message === "vide") return { error: "Ajoutez au moins une piste active avant d'ouvrir l'antenne." };
    return { error: dbError(e) };
  }
}

export async function saveTrackAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("radio.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  const title = str(f, "title"), artist = str(f, "artist"), kind = str(f, "kind"), url = str(f, "audioUrl");
  const duration = parseDuration(str(f, "duration"));
  const clipId = str(f, "clipId");
  if (!title) return { error: "Le titre est obligatoire." };
  if (!(kind in RADIO_KINDS)) return { error: "Type de piste inconnu." };
  if (!/^https:\/\/\S+$/.test(url) && !/^\/api\/media\/[0-9a-f-]{36}$/.test(url)) return { error: "Le lien du fichier audio doit commencer par https://" };
  if (!duration || duration < 5) return { error: "Durée introuvable : saisissez-la (par exemple 1:05:30)." };
  if (duration > 6 * 3600) return { error: "Une piste ne peut pas dépasser 6 heures." };
  try {
    await changeGrid(auth.session.userId, async (db) => {
      const vals = [title, artist, kind, url, duration, UUID.test(clipId) ? clipId : null];
      if (UUID.test(id)) {
        const r = await db.query(`update radio_tracks set title=$1, artist=$2, kind=$3, audio_url=$4, duration_seconds=$5, clip_id=$6 where id=$7`, [...vals, id]);
        if (!r.rowCount) throw new Error("introuvable");
      } else {
        await db.query(
          `insert into radio_tracks (title, artist, kind, audio_url, duration_seconds, clip_id, position, created_by)
           values ($1,$2,$3,$4,$5,$6,(select coalesce(max(position), 0) + 1 from radio_tracks),$7)`, [...vals, auth.session.userId]);
      }
    });
    revalidatePath("/radio");
    return { ok: true, message: UUID.test(id) ? "Piste enregistrée." : "Piste ajoutée à la fin de la grille." };
  } catch (e) {
    return { error: dbError(e) };
  }
}

/** Monter, descendre, activer/désactiver une piste. */
export async function trackCommandAction(f: FormData): Promise<void> {
  const auth = await actionSession("radio.manage");
  if ("error" in auth) return;
  const id = str(f, "id"), cmd = str(f, "cmd");
  if (!UUID.test(id)) return;
  await changeGrid(auth.session.userId, async (db) => {
    if (cmd === "toggle") { await db.query("update radio_tracks set active = not active where id = $1", [id]); return; }
    if (cmd !== "up" && cmd !== "down") return;
    const all = (await db.query("select id from radio_tracks order by position, created_at")).rows as { id: string }[];
    const i = all.findIndex((t) => t.id === id), j = cmd === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= all.length) return;
    [all[i], all[j]] = [all[j], all[i]];
    await db.query("update radio_tracks t set position = o.n from unnest($1::uuid[]) with ordinality o(id, n) where t.id = o.id", [all.map((t) => t.id)]);
  }).catch(() => {});
  revalidatePath("/radio");
}

export async function deleteTrackAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("radio.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  if (!UUID.test(id)) return { error: "Piste introuvable." };
  try {
    await changeGrid(auth.session.userId, async (db) => { await db.query("delete from radio_tracks where id = $1", [id]); });
    revalidatePath("/radio");
    return { ok: true, redirect: "/admin/radio" };
  } catch (e) {
    return { error: dbError(e) };
  }
}
