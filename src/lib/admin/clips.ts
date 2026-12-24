import "server-only";
import { withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";
import { BOOKS } from "@/lib/bible/books";
import { formatRef } from "@/lib/bible/refs";

export type AdminClip = {
  id: string; slug: string; title: string; description: string; kind: string; url: string; published: boolean;
  isFullVideo: boolean; startSeconds: number; endSeconds: number | null; fullDuration: string | null; cover: string | null; audioUrl: string | null;
  eventId: string | null; speakerId: string | null; churchId: string | null; date: string | null; verses: string; testimonyIds: string[];
};

export const PLACEHOLDER = "VIDEO_ID_A_RENSEIGNER";

export async function listClips(session: Session) {
  return withUser(session.userId, async (c) => (await c.query(
    `select c.id, c.slug, c.title, c.kind, c.published, c.is_full_video, c.recorded_on, c.cover_url, c.full_duration, c.start_seconds, c.end_seconds, s.url
     from video_clips c join video_sources s on s.id = c.source_id order by c.recorded_on desc nulls last, c.created_at desc`)).rows);
}

export async function getClipForEdit(session: Session, id: string): Promise<AdminClip | null> {
  return withUser(session.userId, async (c) => {
    const r = (await c.query(
      `select c.*, s.url,
        coalesce((select json_agg(json_build_object('b', v.book_id, 'c', v.chapter, 's', v.verse_start, 'e', v.verse_end)) from sermon_verses v where v.clip_id = c.id), '[]') verses,
        coalesce((select array_agg(testimony_id) from testimony_clip_relations r where r.clip_id = c.id), '{}') testimony_ids
       from video_clips c join video_sources s on s.id = c.source_id where c.id = $1`, [id])).rows[0];
    if (!r) return null;
    return {
      id: r.id, slug: r.slug, title: r.title, description: r.description, kind: r.kind, url: String(r.url).replace(/#.*$/, ""),
      published: r.published, isFullVideo: r.is_full_video, startSeconds: r.start_seconds, endSeconds: r.end_seconds, fullDuration: r.full_duration, audioUrl: r.audio_url ?? null,
      cover: r.cover_url, eventId: r.event_id, speakerId: r.speaker_id, churchId: r.church_id,
      date: r.recorded_on ? new Date(r.recorded_on).toISOString().slice(0, 10) : null,
      verses: (r.verses as { b: number; c: number; s: number; e: number | null }[])
        .map((v) => formatRef({ book: BOOKS[v.b - 1].osis, chapter: v.c, verseStart: v.s, verseEnd: v.e ?? undefined })).join(" ; "),
      testimonyIds: r.testimony_ids,
    };
  });
}

export async function publishedTestimonies(session: Session) {
  return withUser(session.userId, async (c) =>
    (await c.query("select id, title from testimonies where status = 'publie' order by published_at desc limit 200")).rows as { id: string; title: string }[]);
}
