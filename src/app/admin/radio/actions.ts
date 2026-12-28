"use server";
import { revalidatePath } from "next/cache";
import type { PoolClient } from "pg";
import { withUser } from "@/lib/db";
import { actionSession, dbError, on, str, type ActionState } from "@/lib/admin/guard";
import { parseDuration, PROGRAM_MODES, RADIO_KINDS, RADIO_THEMES, reanchor, smartOrder, type ProgramMode, type Programmable } from "@/lib/radio";
import { analyze, discover, groqConfigured, RadioAiError, safeUrl, type Found, type LocalAudio } from "@/lib/radio-ai";
import { chunkedInfo, readChunkedRange } from "@/lib/storage";

const MEDIA = /^\/api\/media\/([0-9a-f-]{36})$/;
/** Fichier déposé sur Sage MSA : lu directement dans Neon pour l'analyse. */
async function localAudio(url: string): Promise<LocalAudio | undefined> {
  const id = MEDIA.exec(url)?.[1];
  const info = id ? await chunkedInfo(null, id) : undefined;
  return id && info ? { size: Number(info.size), mime: info.mime, read: (a, b) => readChunkedRange(null, id, a, b) } : undefined;
}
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
  const theme = str(f, "theme"), series = str(f, "series").slice(0, 120), part = Number(str(f, "part")) || null, summary = str(f, "summary").slice(0, 600);
  if (theme && !(RADIO_THEMES as readonly string[]).includes(theme)) return { error: "Thème inconnu." };
  if (!title) return { error: "Le titre est obligatoire." };
  if (!(kind in RADIO_KINDS)) return { error: "Type de piste inconnu." };
  if (!/^https:\/\/\S+$/.test(url) && !/^\/api\/media\/[0-9a-f-]{36}$/.test(url)) return { error: "Le lien du fichier audio doit commencer par https://" };
  if (!duration || duration < 5) return { error: "Durée introuvable : saisissez-la (par exemple 1:05:30)." };
  if (duration > 6 * 3600) return { error: "Une piste ne peut pas dépasser 6 heures." };
  try {
    await changeGrid(auth.session.userId, async (db) => {
      const vals = [title, artist, kind, url, duration, UUID.test(clipId) ? clipId : null, theme || null, series || null,
        series && part && part >= 1 && part <= 999 ? Math.floor(part) : null, summary || null];
      if (UUID.test(id)) {
        const r = await db.query(`update radio_tracks set title=$1, artist=$2, kind=$3, audio_url=$4, duration_seconds=$5, clip_id=$6,
          theme=$7, series=$8, series_part=$9, summary=$10 where id=$11`, [...vals, id]);
        if (!r.rowCount) throw new Error("introuvable");
      } else {
        await db.query(
          `insert into radio_tracks (title, artist, kind, audio_url, duration_seconds, clip_id, theme, series, series_part, summary, position, created_by)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,(select coalesce(max(position), 0) + 1 from radio_tracks),$11)`, [...vals, auth.session.userId]);
      }
    });
    revalidatePath("/radio");
    return { ok: true, message: UUID.test(id) ? "Piste enregistrée." : "Piste ajoutée à la fin de la grille." };
  } catch (e) {
    return { error: /radio_tracks_url/.test(String(e)) ? "Ce fichier est déjà dans la grille." : dbError(e) };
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

// ── Groq : récupération, analyse, programmation automatique ─────────────────

const aiMessage = (e: unknown) => (e instanceof RadioAiError ? e.message : "Analyse impossible pour le moment.");
const knownSeries = async (db: PoolClient) =>
  ((await db.query("select distinct series from radio_tracks where series is not null")).rows as { series: string }[]).map((r) => r.series);
const gridTitles = async (db: PoolClient) =>
  ((await db.query("select title from radio_tracks where kind <> 'louange' order by created_at desc limit 60")).rows as { title: string }[]).map((r) => r.title);

/** Liste les fichiers audio d'une source (liens, flux podcast, archive.org, page web), sans les doublons. */
export async function discoverAudiosAction(source: string): Promise<{ items?: Found[]; error?: string }> {
  const auth = await actionSession("radio.manage");
  if ("error" in auth) return auth;
  try {
    const found = await discover(String(source).slice(0, 20000));
    if (!found.length) return { error: "Aucun fichier audio trouvé à cette adresse." };
    const have = new Set(await withUser(auth.session.userId, async (db) =>
      ((await db.query("select audio_url from radio_tracks")).rows as { audio_url: string }[]).map((r) => r.audio_url)));
    return { items: found.filter((x) => !have.has(x.url)).slice(0, 200) };
  } catch (e) {
    return { error: e instanceof RadioAiError ? e.message : "Source inaccessible. Vérifiez le lien." };
  }
}

/** Ajoute un fichier à la grille, analysé par Groq (type, thème, série, résumé). */
export async function importAudioAction(input: { url: string; title: string; duration: number; siblings?: string[] }): Promise<{ ok?: boolean; title?: string; note?: string; error?: string }> {
  const auth = await actionSession("radio.manage");
  if ("error" in auth) return auth;
  const local = MEDIA.test(String(input.url)) ? await localAudio(String(input.url)) : undefined;
  const u = local ? { href: String(input.url) } : safeUrl(String(input.url));
  const duration = Math.round(Number(input.duration));
  if (!u) return { error: "Lien invalide." };
  if (!(duration >= 5 && duration <= 6 * 3600)) return { error: "Durée illisible." };
  const title = String(input.title || "").trim().slice(0, 200) || "Sans titre";
  try {
    const { series, titles } = await withUser(auth.session.userId, async (db) => ({ series: await knownSeries(db), titles: await gridTitles(db) }));
    const siblings = [...(Array.isArray(input.siblings) ? input.siblings.map(String).slice(0, 40) : []), ...titles].map((x) => x.slice(0, 200));
    let a: Awaited<ReturnType<typeof analyze>> | null = null, note: string | undefined;
    if (groqConfigured()) a = await analyze(u.href, title, series, siblings, local, duration).catch((e) => { note = aiMessage(e); return null; });
    else note = "Groq non configuré : piste ajoutée sans analyse.";
    await changeGrid(auth.session.userId, async (db) => {
      await db.query(
        `insert into radio_tracks (title, artist, kind, audio_url, duration_seconds, theme, series, series_part, summary, excerpt, ai_status, ai_at, position, created_by)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,case when $11 = 'aucune' then null else now() end,(select coalesce(max(position), 0) + 1 from radio_tracks),$12)`,
        [a?.title ?? title, a?.artist ?? "", a?.kind ?? "predication", u.href, duration, a?.theme ?? null, a?.series ?? null, a?.part ?? null,
          a?.summary || null, a?.excerpt ?? null, a ? "analysee" : note && groqConfigured() ? "erreur" : "aucune", auth.session.userId]);
    });
    revalidatePath("/radio");
    return { ok: true, title: a?.title ?? title, note: a ? [RADIO_KINDS[a.kind], a.theme, a.series && `${a.series}${a.part ? ` (${a.part})` : ""}`].filter(Boolean).join(" · ") : note };
  } catch (e) {
    return { error: /radio_tracks_url/.test(String(e)) ? "Déjà dans la grille." : dbError(e) };
  }
}

/** (Ré)analyse une piste existante. Le titre et l'orateur saisis à la main sont conservés. */
export async function analyzeTrackAction(id: string): Promise<{ ok?: boolean; note?: string; error?: string }> {
  const auth = await actionSession("radio.manage");
  if ("error" in auth) return auth;
  if (!UUID.test(id)) return { error: "Piste introuvable." };
  if (!groqConfigured()) return { error: "Groq n'est pas configuré (clé GROQ_API_KEY manquante sur Vercel)." };
  try {
    const { t, series, titles } = await withUser(auth.session.userId, async (db) => ({
      t: (await db.query(`select title, artist, audio_url, ai_status, duration_seconds from radio_tracks where id = $1`, [id])).rows[0] as { title: string; artist: string; audio_url: string; ai_status: string; duration_seconds: number } | undefined,
      series: await knownSeries(db), titles: await gridTitles(db),
    }));
    if (!t) return { error: "Piste introuvable." };
    const a = await analyze(t.audio_url, t.title, series, titles, await localAudio(t.audio_url), t.duration_seconds).catch(async (e) => {
      await withUser(auth.session.userId, (db) => db.query("update radio_tracks set ai_status = 'erreur', ai_at = now() where id = $1", [id]));
      throw e;
    });
    const fresh = t.ai_status === "aucune" && !t.artist;
    await withUser(auth.session.userId, (db) => db.query(
      `update radio_tracks set kind=$2, theme=$3, series=$4, series_part=$5, summary=$6, excerpt=$7, ai_status='analysee', ai_at=now(),
         title = case when $8 then $9 else title end, artist = case when artist = '' then $10 else artist end where id = $1`,
      [id, a.kind, a.theme, a.series, a.part, a.summary || null, a.excerpt, fresh, a.title, a.artist]));
    revalidatePath("/admin/radio"); revalidatePath("/radio");
    return { ok: true, note: [RADIO_KINDS[a.kind], a.theme, a.series].filter(Boolean).join(" · ") };
  } catch (e) {
    return { error: aiMessage(e) };
  }
}

/** Mode de programmation, et réorganisation de la grille selon ce mode. */
export async function organizeAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("radio.manage");
  if ("error" in auth) return auth;
  const mode = str(f, "mode") as ProgramMode;
  if (!(mode in PROGRAM_MODES)) return { error: "Mode inconnu." };
  try {
    await changeGrid(auth.session.userId, async (db) => {
      await db.query("update radio_settings set program_mode = $1", [mode]);
      if (mode === "manuel") return;
      const all = (await db.query(`select id, title, kind, theme, series, series_part part, active from radio_tracks order by position, created_at`)).rows as Programmable[];
      const order = smartOrder(all, mode).map((t) => t.id);
      await db.query("update radio_tracks t set position = o.n from unnest($1::uuid[]) with ordinality o(id, n) where t.id = o.id", [order]);
    });
    revalidatePath("/radio");
    return { ok: true, message: mode === "manuel" ? "Mode manuel : l'ordre ne sera plus modifié automatiquement." : "Grille réorganisée. La piste en cours continue." };
  } catch (e) {
    return { error: dbError(e) };
  }
}
