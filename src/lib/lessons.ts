import "server-only";
import { z } from "zod";
import { asVisitor, hasDatabase, withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";
import { UserError } from "@/lib/community";

// « Leçons du culte » : question de la semaine, réponses des membres, votes, points.
// Logique partagée par le site (actions serveur) et l'API mobile.

export type LessonQuestion = {
  id: string; title: string; context: string; opensAt: string; closesAt: string; open: boolean; status: "brouillon" | "publie";
  answerCount: number; event?: { slug: string; name: string }; clip?: { slug: string; title: string };
};
export type LessonAnswer = {
  id: string; questionId: string; authorName: string; church?: string; body: string; status: "publie" | "masque";
  voteCount: number; reportCount: number; createdAt: string; mine: boolean; votedByMe: boolean; reportedByMe: boolean; rank?: number;
};
export type LeaderRow = { userId: string; name: string; church?: string; points: number; answers: number; podiums: number; rank: number; me: boolean };
export type MyPoints = { semaine: number; mois: number; total: number; answers: number; podiums: number };
export const PERIODS = { semaine: "Cette semaine", mois: "Ce mois-ci", tout: "Depuis le début" } as const;
export type Period = keyof typeof PERIODS;
export const POINTS_RULES = [
  ["Proposer une réponse", 10], ["Recevoir un vote", 3], ["Voter (3 votes par question)", 1],
  ["Réponse retenue : 1re place", 30], ["Réponse retenue : 2e place", 20], ["Réponse retenue : 3e place", 10],
] as const;

const real = (s: Session | null): s is Session => Boolean(s && !s.demo && hasDatabase());
const iso = (d: unknown) => new Date(d as string).toISOString();
const run = <T>(s: Session | null, fn: Parameters<typeof withUser<T>>[1]) => (real(s) ? withUser<T>(s.userId, fn) : asVisitor<T>(fn));

const Q_SELECT = `
  select q.*, now() between q.opens_at and q.closes_at as is_open,
    (select count(*) from lesson_answers a where a.question_id = q.id and a.status = 'publie')::int as answer_count,
    e.slug as event_slug, e.name as event_name, v.slug as clip_slug, v.title as clip_title
  from lesson_questions q left join events e on e.id = q.event_id left join video_clips v on v.id = q.clip_id`;

function mapQ(r: Record<string, unknown>): LessonQuestion {
  return {
    id: r.id as string, title: r.title as string, context: r.context as string, opensAt: iso(r.opens_at), closesAt: iso(r.closes_at),
    open: Boolean(r.is_open) && r.status === "publie", status: r.status as LessonQuestion["status"], answerCount: (r.answer_count as number) ?? 0,
    event: r.event_slug ? { slug: r.event_slug as string, name: r.event_name as string } : undefined,
    clip: r.clip_slug ? { slug: r.clip_slug as string, title: r.clip_title as string } : undefined,
  };
}

const A_SELECT = `
  select a.*, c.name as church_name, (a.author_id = app_uid()) as mine,
    exists (select 1 from lesson_votes v where v.answer_id = a.id and v.user_id = app_uid()) as voted,
    exists (select 1 from lesson_reports r where r.answer_id = a.id and r.user_id = app_uid()) as reported,
    rank() over (order by a.vote_count desc) as rk
  from lesson_answers a left join churches c on c.id = a.church_id`;

function mapA(r: Record<string, unknown>): LessonAnswer {
  return {
    id: r.id as string, questionId: r.question_id as string, authorName: r.author_name as string, church: (r.church_name as string) ?? undefined,
    body: r.body as string, status: r.status as LessonAnswer["status"], voteCount: r.vote_count as number, reportCount: r.report_count as number,
    createdAt: iso(r.created_at), mine: Boolean(r.mine), votedByMe: Boolean(r.voted), reportedByMe: Boolean(r.reported), rank: Number(r.rk),
  };
}

/** Questions publiées, la plus récente d'abord (la question en cours est la première ouverte). */
export async function listQuestions(session: Session | null, limit = 20): Promise<LessonQuestion[]> {
  if (!hasDatabase()) return [];
  return run(session, async (db) =>
    (await db.query(`${Q_SELECT} where q.status = 'publie' and q.opens_at <= now() order by q.opens_at desc limit $1`, [limit])).rows.map(mapQ));
}

export async function getQuestion(session: Session | null, id: string): Promise<LessonQuestion | null> {
  if (!hasDatabase() || !z.string().uuid().safeParse(id).success) return null;
  return run(session, async (db) => { const r = (await db.query(`${Q_SELECT} where q.id = $1`, [id])).rows[0]; return r ? mapQ(r) : null; });
}

/** Réponses d'une question : les plus votées d'abord (ou les plus récentes). Rang calculé sur les votes. */
export async function listAnswers(session: Session | null, questionId: string, order: "votes" | "recentes" = "votes"): Promise<LessonAnswer[]> {
  if (!hasDatabase() || !z.string().uuid().safeParse(questionId).success) return [];
  return run(session, async (db) => (await db.query(
    `select * from (${A_SELECT} where a.question_id = $1 and (a.status = 'publie' or a.author_id = app_uid())) x
     order by ${order === "recentes" ? "created_at desc" : "vote_count desc, created_at asc"} limit 200`, [questionId])).rows.map(mapA));
}

/** Les 3 réponses retenues (question close) ou en tête (question ouverte). */
export async function topAnswers(session: Session | null, questionId: string, n = 3): Promise<LessonAnswer[]> {
  return (await listAnswers(session, questionId)).filter((a) => a.status === "publie" && a.voteCount > 0).slice(0, n);
}

export const answerInput = z.object({
  body: z.string().trim().min(20, "Écrivez au moins 20 caractères.").max(1500, "1500 caractères au plus."),
});

/** Propose ou modifie sa réponse (une par question, tant que la question est ouverte). */
export async function saveAnswer(session: Session | null, questionId: string, input: unknown): Promise<LessonAnswer> {
  if (!real(session)) throw new UserError("Connectez-vous pour proposer votre leçon.");
  const parsed = answerInput.safeParse(input);
  if (!parsed.success) throw new UserError(parsed.error.issues[0]?.message ?? "Réponse invalide.");
  const q = await getQuestion(session, questionId);
  if (!q || !q.open) throw new UserError("Cette question est close : les réponses ne sont plus acceptées.");
  return withUser(session.userId, async (db) => {
    const profile = (await db.query("select display_name, church_id from user_profiles where user_id = app_uid()")).rows[0] ?? {};
    const { rows } = await db.query(
      `insert into lesson_answers (question_id, author_id, author_name, church_id, body) values ($1, app_uid(), $2, $3, $4)
       on conflict (question_id, author_id) do update set body = excluded.body returning id`,
      [questionId, profile.display_name ?? session.name, profile.church_id ?? null, parsed.data.body]);
    return mapA((await db.query(`select * from (${A_SELECT} where a.question_id = $1) x where id = $2`, [questionId, rows[0].id])).rows[0]);
  });
}

export async function deleteAnswer(session: Session | null, id: string): Promise<void> {
  if (!real(session)) throw new UserError("Connectez-vous.");
  const n = await withUser(session.userId, async (db) => (await db.query("delete from lesson_answers where id = $1 and author_id = app_uid()", [id])).rowCount);
  if (!n) throw new UserError("Réponse introuvable.");
}

/** Vote (ou retire son vote). Renvoie le nouveau compteur. Les règles sont vérifiées en base. */
export async function vote(session: Session | null, answerId: string, on: boolean): Promise<{ voteCount: number; voted: boolean }> {
  if (!real(session)) throw new UserError("Connectez-vous pour voter.");
  if (!z.string().uuid().safeParse(answerId).success) throw new UserError("Réponse introuvable.");
  try {
    return await withUser(session.userId, async (db) => {
      if (on) await db.query("insert into lesson_votes (answer_id, question_id, user_id) select id, question_id, app_uid() from lesson_answers where id = $1 on conflict do nothing", [answerId]);
      else await db.query("delete from lesson_votes where answer_id = $1 and user_id = app_uid()", [answerId]);
      const n = (await db.query("select vote_count from lesson_answers where id = $1", [answerId])).rows[0]?.vote_count as number | undefined;
      if (n === undefined) throw new UserError("Réponse introuvable.");
      return { voteCount: n, voted: on };
    });
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    if (/3 votes|votes sont clos|propre réponse|introuvable/.test(m)) throw new UserError(m.replace(/^error: /, ""));
    throw e;
  }
}

export async function reportAnswer(session: Session | null, id: string, reason = ""): Promise<void> {
  if (!real(session)) throw new UserError("Connectez-vous pour signaler une réponse.");
  if (!z.string().uuid().safeParse(id).success) throw new UserError("Réponse introuvable.");
  await withUser(session.userId, (db) => db.query(
    "insert into lesson_reports (answer_id, user_id, reason) select id, app_uid(), $2 from lesson_answers where id = $1 and author_id <> app_uid() on conflict do nothing",
    [id, reason.slice(0, 300)]));
}

export async function leaderboard(session: Session | null, period: Period = "semaine", limit = 20): Promise<LeaderRow[]> {
  if (!real(session)) return [];
  return withUser(session.userId, async (db) => (await db.query("select * from lesson_leaderboard($1, $2)", [period, limit])).rows.map((r) => ({
    userId: r.user_id, name: r.name, church: r.church ?? undefined, points: Number(r.points), answers: Number(r.answers),
    podiums: Number(r.podiums), rank: Number(r.rank), me: Boolean(r.me),
  })));
}

export async function churchLeaderboard(session: Session | null, period: Period = "mois"): Promise<{ church: string; points: number; members: number }[]> {
  if (!real(session)) return [];
  return withUser(session.userId, async (db) => (await db.query("select * from lesson_church_leaderboard($1)", [period])).rows
    .map((r) => ({ church: r.church, points: Number(r.points), members: Number(r.members) })));
}

export async function myPoints(session: Session | null): Promise<MyPoints | null> {
  if (!real(session)) return null;
  return withUser(session.userId, async (db) => (await db.query("select lesson_my_points() p")).rows[0].p as MyPoints);
}

export async function setLeaderboardVisibility(session: Session | null, visible: boolean): Promise<void> {
  if (!real(session)) throw new UserError("Connectez-vous.");
  await withUser(session.userId, (db) => db.query("update user_profiles set in_leaderboard = $1 where user_id = app_uid()", [visible]));
}

export async function leaderboardVisibility(session: Session | null): Promise<boolean> {
  if (!real(session)) return true;
  return withUser(session.userId, async (db) => (await db.query("select in_leaderboard from user_profiles where user_id = app_uid()")).rows[0]?.in_leaderboard ?? true);
}

// ------------------------------------------------------------------ Administration
export const questionInput = z.object({
  title: z.string().trim().min(10, "Titre : 10 caractères au moins.").max(200),
  context: z.string().trim().max(2000).default(""),
  eventId: z.string().uuid().nullable().or(z.literal("")).transform((v) => v || null),
  clipId: z.string().uuid().nullable().or(z.literal("")).transform((v) => v || null),
  opensAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Date d'ouverture invalide."),
  closesAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Date de clôture invalide."),
  status: z.enum(["brouillon", "publie"]),
});

export async function adminQuestions(session: Session): Promise<LessonQuestion[]> {
  return withUser(session.userId, async (db) => (await db.query(`${Q_SELECT} order by q.opens_at desc limit 100`)).rows.map(mapQ));
}

export async function saveQuestion(session: Session, id: string | null, input: unknown): Promise<string> {
  const p = questionInput.safeParse(input);
  if (!p.success) throw new UserError(p.error.issues[0]?.message ?? "Question invalide.");
  const d = p.data;
  if (Date.parse(d.closesAt) <= Date.parse(d.opensAt)) throw new UserError("La clôture doit suivre l'ouverture.");
  return withUser(session.userId, async (db) => {
    const args = [d.title, d.context, d.eventId, d.clipId, d.opensAt, d.closesAt, d.status];
    const r = id
      ? await db.query(`update lesson_questions set title=$1, context=$2, event_id=$3, clip_id=$4, opens_at=$5, closes_at=$6, status=$7, updated_at=now() where id=$8 returning id`, [...args, id])
      : await db.query(`insert into lesson_questions (title, context, event_id, clip_id, opens_at, closes_at, status, created_by) values ($1,$2,$3,$4,$5,$6,$7,app_uid()) returning id`, args);
    if (!r.rowCount) throw new UserError("Question introuvable ou action non autorisée.");
    return r.rows[0].id as string;
  });
}

export async function deleteQuestion(session: Session, id: string): Promise<void> {
  await withUser(session.userId, (db) => db.query("delete from lesson_questions where id = $1", [id]));
}

/** Réponses signalées ou masquées, toutes questions confondues. */
export async function moderationQueue(session: Session): Promise<(LessonAnswer & { question: string })[]> {
  return withUser(session.userId, async (db) => (await db.query(
    `select x.*, q.title as question from (${A_SELECT} where a.status = 'masque' or a.report_count > 0) x
     join lesson_questions q on q.id = x.question_id order by x.created_at desc limit 100`)).rows.map((r) => ({ ...mapA(r), question: r.question as string })));
}

export async function moderateAnswer(session: Session, id: string, action: "publier" | "masquer"): Promise<void> {
  await withUser(session.userId, async (db) => {
    const n = (await db.query(
      "update lesson_answers set status = $2, report_count = case when $2 = 'publie' then 0 else report_count end where id = $1 and has_perm('lessons.manage')",
      [id, action === "publier" ? "publie" : "masque"])).rowCount;
    if (!n) throw new UserError("Action non autorisée.");
    if (action === "publier") await db.query("delete from lesson_reports where answer_id = $1", [id]);
  });
}
