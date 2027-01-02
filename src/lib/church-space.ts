import "server-only";
import { z } from "zod";
import { withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";
import { UserError } from "@/lib/community";
import { gmt } from "@/lib/admin/guard";
import { EVENT_TYPE_LABELS } from "@/lib/labels";

// Espace des églises locales : propositions des responsables, validation par le comité.

import type { Submission } from "@/lib/church-space-types";
export type { Submission } from "@/lib/church-space-types";
export type ManagedChurch = { id: string; name: string; city: string; slug: string };

const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : null);
const SELECT = `select s.*, c.name as church_name, coalesce(nullif(p.display_name, ''), split_part(u.email, '@', 1)) as author,
    e.slug as event_slug, n.slug as news_slug
  from church_submissions s join churches c on c.id = s.church_id
  left join users u on u.id = s.submitted_by left join user_profiles p on p.user_id = s.submitted_by
  left join events e on e.id = s.event_id left join news_articles n on n.id = s.news_id`;

function map(r: Record<string, unknown>): Submission {
  return {
    id: r.id as string, churchId: r.church_id as string, church: r.church_name as string, kind: r.kind as Submission["kind"],
    status: r.status as Submission["status"], title: r.title as string, subtitle: r.subtitle as string, body: r.body as string,
    eventType: (r.event_type as string) ?? null, startsAt: iso(r.starts_at), endsAt: iso(r.ends_at), venue: r.venue as string, city: r.city as string,
    submittedBy: (r.author as string) ?? null, reviewNote: r.review_note as string, reviewedAt: iso(r.reviewed_at), createdAt: iso(r.created_at)!,
    eventSlug: (r.event_slug as string) ?? null, newsSlug: (r.news_slug as string) ?? null,
  };
}

/** Églises confiées au responsable connecté. */
export async function managedChurches(session: Session): Promise<ManagedChurch[]> {
  return withUser(session.userId, async (db) => (await db.query(
    `select c.id, c.name, c.city, c.slug from church_managers m join churches c on c.id = m.church_id where m.user_id = app_uid() order by c.name`)).rows);
}

export async function churchSubmissions(session: Session, churchId?: string): Promise<Submission[]> {
  return withUser(session.userId, async (db) => (await db.query(
    `${SELECT} ${churchId ? "where s.church_id = $1" : ""} order by s.created_at desc limit 100`, churchId ? [churchId] : [])).rows.map(map));
}

export async function reviewQueue(session: Session): Promise<{ pending: Submission[]; recent: Submission[] }> {
  return withUser(session.userId, async (db) => {
    const pending = (await db.query(`${SELECT} where s.status = 'soumis' order by s.created_at`)).rows.map(map);
    const recent = (await db.query(`${SELECT} where s.status <> 'soumis' order by coalesce(s.reviewed_at, s.updated_at) desc limit 30`)).rows.map(map);
    return { pending, recent };
  });
}

const EVENT_TYPES = Object.keys(EVENT_TYPE_LABELS) as [string, ...string[]];
const base = {
  churchId: z.string().uuid("Choisissez l'église."),
  title: z.string().trim().min(3, "Titre : 3 caractères au moins.").max(200),
  body: z.string().trim().max(8000),
};
export const submissionInput = z.discriminatedUnion("kind", [
  z.object({
    ...base, kind: z.literal("programme"),
    eventType: z.enum(EVENT_TYPES, { message: "Type de programme inconnu." }),
    startsAt: z.string().min(1, "Indiquez la date et l'heure de début."),
    endsAt: z.string().optional().default(""),
    venue: z.string().trim().max(200).default(""),
    city: z.string().trim().max(100).default(""),
  }),
  z.object({
    ...base, kind: z.literal("annonce"),
    subtitle: z.string().trim().max(300).default(""),
    body: z.string().trim().min(30, "L'annonce doit faire au moins 30 caractères.").max(8000),
  }),
]);

/** Crée (id null) ou modifie une proposition en attente. */
export async function saveSubmission(session: Session, id: string | null, input: unknown): Promise<string> {
  const p = submissionInput.safeParse(input);
  if (!p.success) throw new UserError(p.error.issues[0]?.message ?? "Proposition invalide.");
  const d = p.data;
  const starts = d.kind === "programme" ? gmt(d.startsAt) : null;
  const ends = d.kind === "programme" ? gmt(d.endsAt) : null;
  if (d.kind === "programme" && !starts) throw new UserError("Date de début invalide.");
  if (starts && ends && ends < starts) throw new UserError("La fin doit suivre le début.");
  const row = [d.title, d.kind === "annonce" ? d.subtitle : "", d.body, d.kind === "programme" ? d.eventType : null, starts, ends,
    d.kind === "programme" ? d.venue : "", d.kind === "programme" ? d.city : ""];
  return withUser(session.userId, async (db) => {
    if (!(await db.query("select manages_church($1) ok", [d.churchId])).rows[0].ok) throw new UserError("Cette église ne vous est pas confiée.");
    const r = id
      ? await db.query(`update church_submissions set title=$1, subtitle=$2, body=$3, event_type=$4, starts_at=$5, ends_at=$6, venue=$7, city=$8
                        where id = $9 and status = 'soumis' returning id`, [...row, id])
      : await db.query(`insert into church_submissions (title, subtitle, body, event_type, starts_at, ends_at, venue, city, church_id, kind, submitted_by)
                        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, app_uid()) returning id`, [...row, d.churchId, d.kind]);
    if (!r.rowCount) throw new UserError("Cette proposition a déjà été traitée.");
    return r.rows[0].id as string;
  }).catch((e) => { throw e instanceof UserError ? e : new UserError(/déjà été traitée/.test(String(e)) ? "Cette proposition a déjà été traitée." : "Enregistrement impossible. Vérifiez les champs."); });
}

export async function withdrawSubmission(session: Session, id: string): Promise<void> {
  const n = await withUser(session.userId, async (db) => (await db.query("update church_submissions set status = 'retire' where id = $1 and status = 'soumis'", [id])).rowCount);
  if (!n) throw new UserError("Cette proposition a déjà été traitée.");
}

export async function reviewSubmission(session: Session, id: string, decision: "publier" | "refuser", note: string): Promise<void> {
  try {
    await withUser(session.userId, (db) => db.query("select review_church_submission($1, $2, $3)", [id, decision, note.trim().slice(0, 1000)]));
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    if (/déjà été traitée|non autorisée/.test(m)) throw new UserError(m);
    throw new UserError("La décision n'a pas pu être enregistrée.");
  }
}

// ---------------------------------------------------------------- Comptes
export async function churchesOfUser(session: Session, userId: string): Promise<string[]> {
  return withUser(session.userId, async (db) => (await db.query("select church_id from church_managers where user_id = $1", [userId])).rows.map((r) => r.church_id));
}

export async function setChurchesOfUser(session: Session, userId: string, churchIds: string[]): Promise<void> {
  await withUser(session.userId, async (db) => {
    await db.query("delete from church_managers where user_id = $1 and not (church_id = any($2::uuid[]))", [userId, churchIds]);
    if (churchIds.length) await db.query(
      "insert into church_managers (user_id, church_id, granted_by) select $1, unnest($2::uuid[]), app_uid() on conflict do nothing", [userId, churchIds]);
  });
}
