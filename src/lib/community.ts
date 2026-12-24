import "server-only";
import { z } from "zod";
import { asVisitor, hasDatabase, withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";
import type { DonationSettings, PrayerRequest } from "@/lib/types";
import { PRAYER_CATEGORY_LABELS } from "@/lib/labels";

// Sujets de prière, inscriptions aux programmes et réglages des dons :
// logique partagée par le site (actions serveur) et l'API mobile.

export class UserError extends Error {}

/** Message lisible d'une erreur levée par la base (déclencheurs) ou par nos contrôles. */
export function userMessage(e: unknown, fallback = "L'opération a échoué. Réessayez."): string {
  if (e instanceof UserError) return e.message;
  const m = e instanceof Error ? e.message : "";
  if (/inscriptions sont fermées|Complet|place\(s\) par inscription/.test(m)) return m;
  return fallback;
}

const real = (s: Session | null): s is Session => Boolean(s && !s.demo && hasDatabase());

// ------------------------------------------------------------------ Prière
export const PRAYER_CATEGORIES = Object.keys(PRAYER_CATEGORY_LABELS) as [string, ...string[]];

export const prayerInput = z.object({
  body: z.string().trim().min(10, "Écrivez au moins 10 caractères.").max(1000, "1000 caractères au plus."),
  category: z.enum(PRAYER_CATEGORIES).default("autre"),
  anonymous: z.boolean().default(false),
});

const PRAYER_SELECT = `
  select p.*, c.name as church_name,
    (p.author_id = app_uid()) as mine,
    exists (select 1 from prayer_intercessions i where i.request_id = p.id and i.user_id = app_uid() and i.day = current_date) as prayed_today,
    exists (select 1 from prayer_reports r where r.request_id = p.id and r.user_id = app_uid()) as reported_by_me
  from prayer_requests p left join churches c on c.id = p.church_id`;

function mapPrayer(r: Record<string, unknown>): PrayerRequest {
  const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : undefined);
  return {
    id: r.id as string, authorName: r.author_name as string, isAnonymous: r.is_anonymous as boolean,
    church: (r.church_name as string) ?? undefined, category: r.category as PrayerRequest["category"], body: r.body as string,
    status: r.status as PrayerRequest["status"], answeredAt: iso(r.answered_at), answerNote: (r.answer_note as string) ?? undefined,
    prayerCount: r.prayer_count as number, reportCount: r.report_count as number, createdAt: iso(r.created_at)!,
    mine: Boolean(r.mine), prayedToday: Boolean(r.prayed_today), reportedByMe: Boolean(r.reported_by_me),
  };
}

export type PrayerFilter = { scope?: "tous" | "miens" | "exauces" | "moderation"; category?: string; before?: string; limit?: number };

export async function listPrayers(session: Session | null, f: PrayerFilter = {}): Promise<PrayerRequest[]> {
  if (!real(session)) return [];
  const limit = Math.min(Math.max(f.limit ?? 30, 1), 50);
  const where: string[] = [];
  const args: unknown[] = [];
  if (f.scope === "miens") where.push("p.author_id = app_uid()");
  else if (f.scope === "moderation") where.push("(p.status = 'masque' or p.report_count > 0)");
  else where.push("p.status = 'publie'");
  if (f.scope === "exauces") where.push("p.answered_at is not null");
  if (f.category && PRAYER_CATEGORIES.includes(f.category)) { args.push(f.category); where.push(`p.category = $${args.length}`); }
  if (f.before && !Number.isNaN(Date.parse(f.before))) { args.push(f.before); where.push(`p.created_at < $${args.length}`); }
  args.push(limit);
  return withUser(session.userId, async (db) =>
    (await db.query(`${PRAYER_SELECT} where ${where.join(" and ")} order by p.created_at desc limit $${args.length}`, args)).rows.map(mapPrayer));
}

export async function getPrayer(session: Session | null, id: string): Promise<PrayerRequest | null> {
  if (!real(session) || !z.string().uuid().safeParse(id).success) return null;
  return withUser(session.userId, async (db) => {
    const r = (await db.query(`${PRAYER_SELECT} where p.id = $1`, [id])).rows[0];
    return r ? mapPrayer(r) : null;
  });
}

export async function createPrayer(session: Session | null, input: unknown): Promise<PrayerRequest> {
  if (!real(session)) throw new UserError("Connectez-vous pour partager un sujet de prière.");
  const parsed = prayerInput.safeParse(input);
  if (!parsed.success) throw new UserError(parsed.error.issues[0]?.message ?? "Sujet invalide.");
  const { body, category, anonymous } = parsed.data;
  return withUser(session.userId, async (db) => {
    const today = (await db.query("select count(*)::int as n from prayer_requests where author_id = app_uid() and created_at > now() - interval '1 day'")).rows[0].n;
    if (today >= 5) throw new UserError("Vous avez déjà partagé 5 sujets aujourd'hui. Réessayez demain.");
    const profile = (await db.query("select display_name, church_id from user_profiles where user_id = app_uid()")).rows[0] ?? {};
    const { rows } = await db.query(
      `insert into prayer_requests (author_id, author_name, is_anonymous, church_id, category, body)
       values (app_uid(), $1, $2, $3, $4, $5) returning id`,
      [anonymous ? "Anonyme" : (profile.display_name ?? session.name), anonymous, profile.church_id ?? null, category, body]);
    return mapPrayer((await db.query(`${PRAYER_SELECT} where p.id = $1`, [rows[0].id])).rows[0]);
  });
}

/** « Je prie pour toi » (une fois par jour). Renvoie le nouveau compteur. */
export async function prayFor(session: Session | null, id: string): Promise<{ prayerCount: number; prayedToday: true }> {
  if (!real(session)) throw new UserError("Connectez-vous pour prier avec les membres.");
  if (!z.string().uuid().safeParse(id).success) throw new UserError("Sujet introuvable.");
  return withUser(session.userId, async (db) => {
    const exists = (await db.query("select 1 from prayer_requests where id = $1 and status = 'publie'", [id])).rowCount;
    if (!exists) throw new UserError("Sujet introuvable.");
    await db.query("insert into prayer_intercessions (request_id, user_id) values ($1, app_uid()) on conflict do nothing", [id]);
    const n = (await db.query("select prayer_count from prayer_requests where id = $1", [id])).rows[0].prayer_count as number;
    return { prayerCount: n, prayedToday: true as const };
  });
}

export async function reportPrayer(session: Session | null, id: string, reason = ""): Promise<void> {
  if (!real(session)) throw new UserError("Connectez-vous pour signaler un sujet.");
  if (!z.string().uuid().safeParse(id).success) throw new UserError("Sujet introuvable.");
  await withUser(session.userId, (db) =>
    db.query("insert into prayer_reports (request_id, user_id, reason) select id, app_uid(), $2 from prayer_requests where id = $1 and author_id <> app_uid() on conflict do nothing",
      [id, reason.slice(0, 300)]));
}

export async function answerPrayer(session: Session | null, id: string, note: string): Promise<void> {
  if (!real(session)) throw new UserError("Connectez-vous.");
  const n = await withUser(session.userId, async (db) => (await db.query(
    "update prayer_requests set answered_at = coalesce(answered_at, now()), answer_note = nullif($2, '') where id = $1 and author_id = app_uid()",
    [id, note.trim().slice(0, 1000)])).rowCount);
  if (!n) throw new UserError("Sujet introuvable.");
}

export async function deletePrayer(session: Session | null, id: string): Promise<void> {
  if (!real(session)) throw new UserError("Connectez-vous.");
  const n = await withUser(session.userId, async (db) => (await db.query("delete from prayer_requests where id = $1", [id])).rowCount);
  if (!n) throw new UserError("Sujet introuvable.");
}

/** Modération (comité) : rétablir ou masquer un sujet. */
export async function moderatePrayer(session: Session | null, id: string, action: "publier" | "masquer"): Promise<void> {
  if (!real(session)) throw new UserError("Connectez-vous.");
  await withUser(session.userId, async (db) => {
    const n = (await db.query(
      "update prayer_requests set status = $2, report_count = case when $2 = 'publie' then 0 else report_count end where id = $1 and has_perm('prayer.moderate')",
      [id, action === "publier" ? "publie" : "masque"])).rowCount;
    if (!n) throw new UserError("Action non autorisée.");
    if (action === "publier") await db.query("delete from prayer_reports where request_id = $1", [id]);
  });
}

// ------------------------------------------------------------------ Inscriptions
export type MyRegistration = { seats: number; phone: string | null; createdAt: string } | null;

export const registrationInput = z.object({
  seats: z.coerce.number().int().min(1).max(20).default(1),
  phone: z.string().trim().max(30).optional().transform((v) => v || null),
});

export async function myRegistration(session: Session | null, eventId: string): Promise<MyRegistration> {
  if (!real(session)) return null;
  return withUser(session.userId, async (db) => {
    const r = (await db.query("select seats, phone, created_at from event_registrations where event_id = $1 and user_id = app_uid()", [eventId])).rows[0];
    return r ? { seats: r.seats, phone: r.phone, createdAt: new Date(r.created_at).toISOString() } : null;
  });
}

export async function registerForEvent(session: Session | null, eventId: string, input: unknown): Promise<MyRegistration> {
  if (!real(session)) throw new UserError("Connectez-vous pour vous inscrire.");
  const parsed = registrationInput.safeParse(input ?? {});
  if (!parsed.success) throw new UserError("Nombre de places invalide.");
  return withUser(session.userId, async (db) => {
    const name = (await db.query("select display_name from user_profiles where user_id = app_uid()")).rows[0]?.display_name ?? session.name;
    await db.query(
      `insert into event_registrations (event_id, user_id, seats, name, phone) values ($1, app_uid(), $2, $3, $4)
       on conflict (event_id, user_id) do update set seats = excluded.seats, phone = excluded.phone`,
      [eventId, parsed.data.seats, name, parsed.data.phone]);
    const r = (await db.query("select seats, phone, created_at from event_registrations where event_id = $1 and user_id = app_uid()", [eventId])).rows[0];
    return { seats: r.seats, phone: r.phone, createdAt: new Date(r.created_at).toISOString() };
  });
}

export async function unregisterFromEvent(session: Session | null, eventId: string): Promise<void> {
  if (!real(session)) throw new UserError("Connectez-vous.");
  await withUser(session.userId, (db) => db.query("delete from event_registrations where event_id = $1 and user_id = app_uid()", [eventId]));
}

/** Identifiants des programmes auxquels l'utilisateur est inscrit. */
export async function myRegisteredEventIds(session: Session | null): Promise<string[]> {
  if (!real(session)) return [];
  return withUser(session.userId, async (db) => (await db.query("select event_id from event_registrations where user_id = app_uid()")).rows.map((r) => r.event_id as string));
}

export type Registrant = { name: string; email: string; phone: string | null; seats: number; createdAt: string };

/** Liste des inscrits (responsable média / programmes). */
export async function listRegistrants(session: Session | null, eventId: string): Promise<Registrant[]> {
  if (!real(session)) return [];
  return withUser(session.userId, async (db) => (await db.query(
    `select r.name, u.email, r.phone, r.seats, r.created_at from event_registrations r
       join users u on u.id = r.user_id where r.event_id = $1 and has_perm('events.manage') order by r.created_at`, [eventId])).rows
    .map((r) => ({ name: r.name, email: r.email, phone: r.phone, seats: r.seats, createdAt: new Date(r.created_at).toISOString() })));
}

// ------------------------------------------------------------------ Dons
export const DEFAULT_DONATIONS: DonationSettings = {
  url: null,
  title: "Soutenir l'œuvre",
  message: "Vous êtes bénis par cette œuvre et souhaitez y apporter votre pierre ? Vos dons et offrandes soutiennent les programmes, les églises et la diffusion de la Parole.",
  details: "",
};

export async function getDonationSettings(): Promise<DonationSettings> {
  if (!hasDatabase()) return DEFAULT_DONATIONS;
  try {
    const v = await asVisitor(async (db) => (await db.query("select value from site_settings where key = 'dons'")).rows[0]?.value);
    return { ...DEFAULT_DONATIONS, ...(v ?? {}) };
  } catch {
    return DEFAULT_DONATIONS;
  }
}

export const donationInput = z.object({
  url: z.string().trim().max(500).refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), "Le lien doit commencer par https://").transform((v) => v || null),
  title: z.string().trim().min(2).max(120),
  message: z.string().trim().max(1000),
  details: z.string().trim().max(2000),
});

export async function saveDonationSettings(session: Session | null, input: unknown): Promise<void> {
  if (!real(session)) throw new UserError("Connectez-vous.");
  const parsed = donationInput.safeParse(input);
  if (!parsed.success) throw new UserError(parsed.error.issues[0]?.message ?? "Réglages invalides.");
  await withUser(session.userId, (db) => db.query(
    `insert into site_settings (key, value, updated_by, updated_at) values ('dons', $1, app_uid(), now())
     on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now()`,
    [JSON.stringify(parsed.data)]));
}
