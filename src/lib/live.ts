import "server-only";
import { z } from "zod";
import { asVisitor, hasDatabase, withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";
import { UserError } from "@/lib/community";
import { detectPlatform, embedUrl, youtubeId } from "@/lib/video";

// Direct des cultes : un seul direct à la fois, lancé et terminé par l'équipe média.

export type Live = {
  id: string; title: string; url: string; platform: "youtube" | "facebook" | "autre"; embedUrl: string | null;
  startedAt: string; endedAt: string | null; eventId: string | null; event?: { slug: string; name: string }; church?: string;
};

const SELECT = `select l.*, e.slug as event_slug, e.name as event_name, c.name as church_name
  from %T l left join events e on e.id = l.event_id left join churches c on c.id = l.church_id`;

/** Lien d'intégration d'un direct : YouTube (…/live/ID, watch?v=ID) ou Facebook. */
export function liveEmbed(url: string): string | null {
  const id = youtubeId(url);
  if (id && /^[\w-]{11}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
  return detectPlatform(url) === "facebook" ? embedUrl(url) : null;
}

function map(r: Record<string, unknown>): Live {
  const url = r.url as string;
  return {
    id: r.id as string, title: r.title as string, url, platform: r.platform as Live["platform"], embedUrl: liveEmbed(url),
    startedAt: new Date(r.started_at as string).toISOString(), endedAt: r.ended_at ? new Date(r.ended_at as string).toISOString() : null, eventId: (r.event_id as string) ?? null,
    event: r.event_slug ? { slug: r.event_slug as string, name: r.event_name as string } : undefined,
    church: (r.church_name as string) ?? undefined,
  };
}

/** Le direct en cours, ou null. */
export async function currentLive(): Promise<Live | null> {
  if (!hasDatabase()) return null;
  try {
    return await asVisitor(async (db) => {
      const r = (await db.query(`${SELECT.replace("%T", "live_now")} order by l.started_at desc limit 1`)).rows[0];
      return r ? map(r) : null;
    });
  } catch {
    return null;
  }
}

/** Les derniers directs terminés (à revoir). */
export async function pastLives(limit = 8): Promise<Live[]> {
  if (!hasDatabase()) return [];
  return asVisitor(async (db) => (await db.query(
    `${SELECT.replace("%T", "live_streams")} where l.ended_at is not null or l.started_at <= now() - interval '8 hours' order by l.started_at desc limit $1`, [limit])).rows.map(map));
}

export const liveInput = z.object({
  title: z.string().trim().min(3, "Titre : 3 caractères au moins.").max(160),
  url: z.string().trim().max(500).refine((v) => /^https:\/\/[^\s]+$/.test(v), "Le lien doit commencer par https://"),
  eventId: z.string().uuid().nullable().or(z.literal("")).transform((v) => v || null),
});

/** Lance un direct (notifie les membres). Termine d'abord un direct oublié. */
export async function startLive(session: Session, input: unknown): Promise<Live> {
  const p = liveInput.safeParse(input);
  if (!p.success) throw new UserError(p.error.issues[0]?.message ?? "Direct invalide.");
  const { title, url, eventId } = p.data;
  const platform = detectPlatform(url);
  return withUser(session.userId, async (db) => {
    await db.query("update live_streams set ended_at = greatest(now(), started_at) where ended_at is null");
    const church = eventId ? (await db.query("select church_id from events where id = $1", [eventId])).rows[0]?.church_id ?? null : null;
    const { rows } = await db.query(
      `insert into live_streams (title, url, platform, event_id, church_id, started_by) values ($1, $2, $3, $4, $5, app_uid()) returning id`,
      [title, url, platform === "hosted" ? "autre" : platform, eventId, church]);
    if (!rows[0]) throw new UserError("Action non autorisée.");
    return map((await db.query(`${SELECT.replace("%T", "live_streams")} where l.id = $1`, [rows[0].id])).rows[0]);
  });
}

export async function endLive(session: Session): Promise<void> {
  await withUser(session.userId, (db) => db.query("update live_streams set ended_at = greatest(now(), started_at) where ended_at is null"));
}

/** Corrige le lien du direct en cours (sans renvoyer de notification). */
export async function updateLive(session: Session, id: string, input: unknown): Promise<void> {
  const p = liveInput.safeParse(input);
  if (!p.success) throw new UserError(p.error.issues[0]?.message ?? "Direct invalide.");
  const platform = detectPlatform(p.data.url);
  const n = await withUser(session.userId, async (db) => (await db.query(
    "update live_streams set title = $2, url = $3, platform = $4, event_id = $5 where id = $1 and ended_at is null",
    [id, p.data.title, p.data.url, platform === "hosted" ? "autre" : platform, p.data.eventId])).rowCount);
  if (!n) throw new UserError("Ce direct est déjà terminé.");
}

export async function deleteLive(session: Session, id: string): Promise<void> {
  await withUser(session.userId, (db) => db.query("delete from live_streams where id = $1", [id]));
}
