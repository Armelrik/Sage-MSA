"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { withUser } from "@/lib/db";
import { actionSession, dbError, gmt, IMAGE_ERROR, on, opt, safeImage, str, uniqueSlug, type ActionState } from "@/lib/admin/guard";
import { slugify } from "@/lib/data";
import { EVENT_STATUS_LABELS, EVENT_TYPE_LABELS } from "@/lib/labels";
import { deliverPending } from "@/lib/notify/deliver";

const UUID = z.string().uuid();
const uuidOrNull = (v: string) => (UUID.safeParse(v).success ? v : null);

export async function saveEventAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("events.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  const name = str(f, "name");
  const type = str(f, "type");
  const status = str(f, "status");
  const startsAt = gmt(str(f, "startsAt"));
  const endsAt = gmt(str(f, "endsAt"));
  if (name.length < 3) return { error: "Nom du programme trop court." };
  if (!(type in EVENT_TYPE_LABELS) || !(status in EVENT_STATUS_LABELS)) return { error: "Type ou statut invalide." };
  if (!startsAt) return { error: "Indiquez la date et l'heure de début." };
  if (endsAt && endsAt < startsAt) return { error: "La fin doit être après le début." };
  const city = str(f, "city"), country = str(f, "country");
  if (!city || !country) return { error: "Ville et pays sont obligatoires." };
  const poster = safeImage(f.get("poster"));
  if (poster === false) return { error: IMAGE_ERROR };
  const speakers = f.getAll("speakers").map(String).filter((s) => UUID.safeParse(s).success);
  const featured = on(f, "featured");
  const external = opt(f, "externalOrganizer");
  const registrationOpen = on(f, "registrationOpen");
  const capacity = str(f, "capacity") ? Number(str(f, "capacity")) : null;
  const maxSeats = Number(str(f, "maxSeats") || 5);
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000)) return { error: "Capacité invalide (nombre de places)." };
  if (!Number.isInteger(maxSeats) || maxSeats < 1 || maxSeats > 20) return { error: "Places par inscription : entre 1 et 20." };
  const values = [name, opt(f, "series"), opt(f, "theme"), type, str(f, "description"), startsAt, endsAt, country, city, str(f, "venue"),
    uuidOrNull(str(f, "churchId")), poster, status, featured, registrationOpen, capacity, maxSeats];
  try {
    const eventId = await withUser(auth.session.userId, async (c) => {
      if (featured) await c.query("update events set featured = false where featured and id is distinct from $1", [id || null]);
      let eid = id;
      if (id) {
        const r = await c.query(
          `update events set name=$1, series=$2, theme=$3, type=$4, description=$5, starts_at=$6, ends_at=$7, country=$8, city=$9, venue=$10,
             church_id=$11, poster_url=$12, status=$13, featured=$14, registration_open=$15, capacity=$16, max_seats=$17, updated_at=now() where id=$18`, [...values, id]);
        if (!r.rowCount) throw new Error("introuvable");
      } else {
        eid = (await c.query(
          `insert into events (name, series, theme, type, description, starts_at, ends_at, country, city, venue, church_id, poster_url, status, featured,
             registration_open, capacity, max_seats, slug)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) returning id`,
          [...values, await uniqueSlug(c, "events", `${slugify(name)}-${startsAt.slice(0, 10)}`)])).rows[0].id;
      }
      await c.query("delete from event_speakers where event_id = $1", [eid]);
      for (const s of speakers) await c.query("insert into event_speakers (event_id, speaker_id) values ($1,$2)", [eid, s]);
      await c.query("delete from event_organizers where event_id = $1 and external_name is not null", [eid]);
      if (external) await c.query("insert into event_organizers (event_id, external_name) values ($1,$2)", [eid, external]);
      return eid;
    });
    revalidatePath("/", "layout");
    if (!id && status === "annonce") after(() => deliverPending().catch(() => {}));
    return id ? { ok: true, message: "Programme enregistré." } : { ok: true, redirect: `/admin/programmes/${eventId}?cree=1` };
  } catch (e) {
    return { error: dbError(e) };
  }
}

export async function deleteEventAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("events.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  if (!UUID.safeParse(id).success) return { error: "Programme introuvable." };
  try {
    await withUser(auth.session.userId, (c) => c.query("delete from events where id = $1", [id]));
    revalidatePath("/", "layout");
  } catch (e) {
    return { error: dbError(e) };
  }
  redirect("/admin/programmes?supprime=1");
}

export async function saveChurchAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("events.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  const name = str(f, "name"), city = str(f, "city"), country = str(f, "country");
  if (name.length < 3 || !city || !country) return { error: "Nom, ville et pays sont obligatoires." };
  const logo = safeImage(f.get("logo"));
  if (logo === false) return { error: IMAGE_ERROR };
  const isMain = on(f, "isMain");
  const values = [name, country, city, str(f, "description"), logo, opt(f, "leader"), opt(f, "contact"), isMain];
  try {
    const cid = await withUser(auth.session.userId, async (c) => {
      if (isMain) await c.query("update churches set is_main = false where is_main and id is distinct from $1", [id || null]);
      if (id) {
        await c.query("update churches set name=$1, country=$2, city=$3, description=$4, logo_url=$5, leader=$6, public_contact=$7, is_main=$8, updated_at=now() where id=$9", [...values, id]);
        return id;
      }
      return (await c.query(
        "insert into churches (name, country, city, description, logo_url, leader, public_contact, is_main, slug) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id",
        [...values, await uniqueSlug(c, "churches", slugify(`${name}-${city}`))])).rows[0].id as string;
    });
    revalidatePath("/", "layout");
    return id ? { ok: true, message: "Église enregistrée." } : { ok: true, redirect: `/admin/eglises/${cid}?cree=1` };
  } catch (e) {
    return { error: dbError(e) };
  }
}

export async function deleteChurchAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("events.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  if (!UUID.safeParse(id).success) return { error: "Église introuvable." };
  try {
    const used = await withUser(auth.session.userId, async (c) => {
      const n = (await c.query(
        `select (select count(*) from events where church_id = $1) + (select count(*) from testimonies where church_id = $1)
           + (select count(*) from video_clips where church_id = $1) n`, [id])).rows[0].n;
      if (Number(n) > 0) return Number(n);
      await c.query("delete from churches where id = $1", [id]);
      return 0;
    });
    if (used) return { error: `Cette église est encore liée à ${used} programme(s), témoignage(s) ou vidéo(s) : modifiez-les d'abord.` };
    revalidatePath("/", "layout");
  } catch (e) {
    return { error: dbError(e) };
  }
  redirect("/admin/eglises?supprime=1");
}

export async function saveSpeakerAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("events.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  const name = str(f, "name");
  if (name.length < 3) return { error: "Nom trop court." };
  const photo = safeImage(f.get("photo"));
  if (photo === false) return { error: IMAGE_ERROR };
  const values = [name, str(f, "role"), photo, str(f, "bio"), str(f, "ministry"), opt(f, "organization"), opt(f, "country")];
  try {
    const sid = await withUser(auth.session.userId, async (c) => {
      if (id) {
        await c.query("update speakers set name=$1, role=$2, photo_url=$3, bio=$4, ministry=$5, organization=$6, country=$7, updated_at=now() where id=$8", [...values, id]);
        return id;
      }
      return (await c.query(
        "insert into speakers (name, role, photo_url, bio, ministry, organization, country, slug) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id",
        [...values, await uniqueSlug(c, "speakers", slugify(name))])).rows[0].id as string;
    });
    revalidatePath("/", "layout");
    return id ? { ok: true, message: "Intervenant enregistré." } : { ok: true, redirect: `/admin/intervenants/${sid}?cree=1` };
  } catch (e) {
    return { error: dbError(e) };
  }
}

export async function deleteSpeakerAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("events.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  if (!UUID.safeParse(id).success) return { error: "Intervenant introuvable." };
  try {
    await withUser(auth.session.userId, (c) => c.query("delete from speakers where id = $1", [id]));
    revalidatePath("/", "layout");
  } catch (e) {
    return { error: dbError(e) };
  }
  redirect("/admin/intervenants?supprime=1");
}
