"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { withUser } from "@/lib/db";
import { actionSession, dbError, IMAGE_ERROR, on, opt, safeImage, str, uniqueSlug, type ActionState } from "@/lib/admin/guard";
import { parseRef } from "@/lib/bible/refs";
import { bookByOsis } from "@/lib/bible/books";
import { detectPlatform, parseTimecode, youtubeId } from "@/lib/video";
import { slugify } from "@/lib/data";
import { CLIP_KIND_LABELS } from "@/lib/labels";
import { deliverPending } from "@/lib/notify/deliver";

const UUID = z.string().uuid();

function canonicalUrl(url: string) {
  const id = youtubeId(url);
  return id ? `https://www.youtube.com/watch?v=${id}` : url;
}

export async function saveClipAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("media.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  const title = str(f, "title");
  const url = str(f, "url");
  const kind = str(f, "kind");
  if (title.length < 3) return { error: "Titre trop court." };
  if (!(kind in CLIP_KIND_LABELS)) return { error: "Type de vidéo invalide." };
  let parsedUrl: URL;
  try { parsedUrl = new URL(url); } catch { return { error: "Lien de la vidéo invalide (copiez l'adresse YouTube ou Facebook)." }; }
  if (parsedUrl.protocol !== "https:") return { error: "Le lien doit commencer par https://" };
  const platform = detectPlatform(url);
  if (platform === "youtube" && !/^[\w-]{11}$/.test(youtubeId(url) ?? "")) return { error: "Lien YouTube non reconnu." };

  const full = str(f, "mode") !== "extract";
  const start = full ? 0 : parseTimecode(str(f, "start") || "0");
  const end = full || !str(f, "end") ? null : parseTimecode(str(f, "end"));
  if (start === null) return { error: "Début invalide (format 1:02:30)." };
  if (!full && str(f, "end") && (end === null || end <= start)) return { error: "La fin doit être après le début (format 1:02:30)." };
  const fullDuration = opt(f, "fullDuration");
  if (fullDuration && !/^\d{1,2}(:[0-5]\d){1,2}$/.test(fullDuration)) return { error: "Durée invalide (format 2:43:09)." };

  let cover = safeImage(f.get("cover"));
  if (cover === false) return { error: IMAGE_ERROR };
  if (!cover && platform === "youtube") cover = `https://i.ytimg.com/vi/${youtubeId(url)}/hqdefault.jpg`;

  const verses: NonNullable<ReturnType<typeof parseRef>>[] = [];
  for (const part of str(f, "verses").split(/[;\n]+/).map((s) => s.trim()).filter(Boolean)) {
    const ref = parseRef(part);
    if (!ref) return { error: `Référence biblique non reconnue : « ${part} » (exemple : Marc 5:34).` };
    verses.push(ref);
  }
  const testimonyIds = f.getAll("testimonies").map(String).filter((x) => UUID.safeParse(x).success);
  const ref = (k: string) => (UUID.safeParse(str(f, k)).success ? str(f, k) : null);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(str(f, "date")) ? str(f, "date") : null;
  if (!date) return { error: "Indiquez la date de la prédication." };
  const published = on(f, "published");
  const audioUrl = opt(f, "audioUrl");
  if (audioUrl && !/^https:\/\/\S+$/.test(audioUrl)) return { error: "Le lien audio doit commencer par https://" };

  try {
    const saved = await withUser(auth.session.userId, async (c) => {
      const canon = canonicalUrl(url);
      const src = (await c.query(
        `insert into video_sources (url, platform, duration_seconds, event_id) values ($1,$2,$3,$4)
         on conflict (url) do update set duration_seconds = coalesce(excluded.duration_seconds, video_sources.duration_seconds) returning id`,
        [canon, platform, full && fullDuration ? parseTimecode(fullDuration) : null, ref("eventId")])).rows[0].id;
      const values = [title, str(f, "description"), kind, start, end, full, cover, ref("speakerId"), ref("churchId"), ref("eventId"), date, published, full ? fullDuration : null, src, audioUrl];
      let clipId = id;
      let slug: string;
      if (id) {
        const r = await c.query(
          `update video_clips set title=$1, description=$2, kind=$3, start_seconds=$4, end_seconds=$5, is_full_video=$6, cover_url=$7,
             speaker_id=$8, church_id=$9, event_id=$10, recorded_on=$11, published=$12, full_duration=$13, source_id=$14, audio_url=$15
           where id = $16 returning slug`, [...values, id]);
        if (!r.rowCount) throw new Error("introuvable");
        slug = r.rows[0].slug;
      } else {
        slug = await uniqueSlug(c, "video_clips", slugify(title));
        const r = await c.query(
          `insert into video_clips (title, description, kind, start_seconds, end_seconds, is_full_video, cover_url, speaker_id, church_id, event_id,
             recorded_on, published, full_duration, source_id, audio_url, slug) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) returning id`,
          [...values, slug]);
        clipId = r.rows[0].id;
      }
      await c.query("delete from sermon_verses where clip_id = $1", [clipId]);
      for (const v of verses)
        await c.query("insert into sermon_verses (clip_id, book_id, chapter, verse_start, verse_end) values ($1,$2,$3,$4,$5)",
          [clipId, bookByOsis(v.book)!.order, v.chapter, v.verseStart, v.verseEnd ?? null]);
      await c.query("delete from testimony_clip_relations where clip_id = $1", [clipId]);
      for (const t of testimonyIds)
        await c.query("insert into testimony_clip_relations (testimony_id, clip_id) values ($1,$2) on conflict do nothing", [t, clipId]);
      // Sources devenues inutiles (ancien lien remplacé)
      await c.query("delete from video_sources s where not exists (select 1 from video_clips c where c.source_id = s.id)");
      return { clipId, slug };
    });
    revalidatePath("/extraits");
    if (published) after(() => deliverPending().catch(() => {}));
    return id
      ? { ok: true, message: `Vidéo enregistrée.${published ? "" : " Elle n'est pas encore publiée."}` }
      : { ok: true, redirect: `/admin/extraits/${saved.clipId}?cree=1` };
  } catch (e) {
    return { error: dbError(e) };
  }
}

export async function deleteClipAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("media.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  if (!UUID.safeParse(id).success) return { error: "Vidéo introuvable." };
  try {
    await withUser(auth.session.userId, async (c) => {
      await c.query("delete from video_clips where id = $1", [id]);
      await c.query("delete from video_sources s where not exists (select 1 from video_clips c where c.source_id = s.id)");
    });
    revalidatePath("/extraits");
  } catch (e) {
    return { error: dbError(e) };
  }
  redirect("/admin/extraits?supprime=1");
}

/** Titre et miniature d'une vidéo YouTube (oEmbed public). */
export async function youtubeInfoAction(url: string): Promise<{ title?: string; error?: string }> {
  const auth = await actionSession("media.manage");
  if ("error" in auth) return auth;
  const vid = youtubeId(url);
  if (!vid || !/^[\w-]{11}$/.test(vid)) return { error: "Lien YouTube non reconnu." };
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${vid}`)}`, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return { error: "Vidéo introuvable ou privée." };
    const j = (await res.json()) as { title?: string };
    return { title: j.title?.replace(/^\(\d+\)\s*/, "").trim() };
  } catch {
    return { error: "YouTube ne répond pas, saisissez le titre à la main." };
  }
}
