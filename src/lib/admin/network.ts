import "server-only";
import { withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";

export async function listEvents(session: Session) {
  return withUser(session.userId, async (c) => (await c.query(
    `select e.id, e.slug, e.name, e.type, e.status, e.starts_at, e.city, e.featured, e.poster_url,
       (select count(*) from video_clips v where v.event_id = e.id)::int clips
     from events e order by e.starts_at desc`)).rows);
}

export type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export async function getEventForEdit(session: Session, id: string): Promise<Row | null> {
  return withUser(session.userId, async (c) => {
    const r = (await c.query(
      `select e.*, coalesce((select array_agg(speaker_id) from event_speakers s where s.event_id = e.id), '{}') speaker_ids,
         (select external_name from event_organizers o where o.event_id = e.id and o.external_name is not null limit 1) external_organizer
       from events e where id = $1`, [id])).rows[0];
    return r ?? null;
  });
}

export async function listChurches(session: Session) {
  return withUser(session.userId, async (c) => (await c.query(
    `select ch.*, (select count(*) from events e where e.church_id = ch.id)::int events,
       (select count(*) from testimonies t where t.church_id = ch.id)::int testimonies
     from churches ch order by is_main desc, name`)).rows);
}

export async function listSpeakers(session: Session) {
  return withUser(session.userId, async (c) => (await c.query(
    `select s.*, (select count(*) from event_speakers es where es.speaker_id = s.id)::int events,
       (select count(*) from video_clips v where v.speaker_id = s.id)::int clips
     from speakers s order by name`)).rows);
}

export async function getRow(session: Session, table: "churches" | "speakers", id: string): Promise<Row | null> {
  return withUser(session.userId, async (c) => (await c.query(`select * from ${table} where id = $1`, [id])).rows[0] ?? null);
}
