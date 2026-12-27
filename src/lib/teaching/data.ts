import "server-only";
import { cache } from "react";
import type { PoolClient } from "pg";
import { asVisitor, hasDatabase, withUser } from "@/lib/db";
import type { TeachingEntry, TeachingKind } from "./structure";

// Lecture des fiches « Comprendre la Bible ». Visiteur : fiches publiées uniquement (RLS).

const SELECT = "select id, kind, key, title, subtitle, summary, content, position, status, updated_at from teaching_entries";

const map = (r: Record<string, unknown>): TeachingEntry => ({
  id: String(r.id), kind: r.kind as TeachingKind, key: String(r.key), title: String(r.title), subtitle: String(r.subtitle ?? ""),
  summary: String(r.summary ?? ""), content: (r.content ?? {}) as Record<string, unknown>, position: Number(r.position ?? 0),
  status: r.status as TeachingEntry["status"], updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at ?? ""),
});

const run = <T,>(userId: string | null | undefined, fn: (c: PoolClient) => Promise<T>, empty: T): Promise<T> =>
  !hasDatabase() ? Promise.resolve(empty) : userId ? withUser(userId, fn) : asVisitor(fn);

/** Toutes les fiches visibles (publiées ; avec les brouillons pour l'équipe connectée via userId). */
export const listTeaching = cache(async (userId?: string | null): Promise<TeachingEntry[]> =>
  run(userId, async (c) => (await c.query(`${SELECT} order by kind, position, title`)).rows.map(map), []));

export const getTeaching = cache(async <C,>(kind: TeachingKind, key: string, userId?: string | null): Promise<TeachingEntry<C> | null> =>
  run(userId, async (c) => {
    const r = (await c.query(`${SELECT} where kind = $1 and key = $2`, [kind, key])).rows[0];
    return r ? (map(r) as TeachingEntry<C>) : null;
  }, null));

/** Fiches publiées d'un type, indexées par clé. */
export async function teachingByKey(kind: TeachingKind): Promise<Map<string, TeachingEntry>> {
  return new Map((await listTeaching()).filter((e) => e.kind === kind).map((e) => [e.key, e]));
}
