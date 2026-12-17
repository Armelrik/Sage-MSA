import "server-only";
import { z } from "zod";
import { withUser } from "@/lib/db";
import { BOOKS, bookByOsis } from "@/lib/bible/books";
import { parseRef } from "@/lib/bible/refs";
import type { Store } from "@/lib/personal";

// Synchronisation des données personnelles (privées) entre l'appareil et Neon.
// Toutes les requêtes passent par withUser : la RLS garantit qu'un utilisateur
// ne lit ni n'écrit jamais les données d'un autre.

const s = (max: number) => z.string().max(max);
const iso = s(40);
const card = z.object({
  ease: z.number().min(1).max(5), intervalDays: z.number().int().min(0).max(3650), repetitions: z.number().int().min(0).max(10000),
  lapses: z.number().int().min(0).max(10000), dueAt: iso, level: z.enum(["nouveau", "apprentissage", "a_reviser", "maitrise"]),
});

export const storeSchema = z.object({
  highlights: z.array(z.object({ key: s(40), color: s(60) })).max(5000),
  notes: z.array(z.object({ key: s(40), ref: s(80), body: s(20000), updatedAt: iso })).max(5000),
  favorites: z.array(z.object({ key: s(40), ref: s(80), text: s(4000), addedAt: iso })).max(5000),
  memoLists: z.array(z.object({ id: s(60), name: s(120) })).max(200),
  memoItems: z.array(z.object({ id: s(60), listId: s(60), ref: s(80), href: s(300), text: s(4000), card })).max(2000),
  meditations: z.array(z.object({
    id: s(60), title: s(300), date: s(10), mode: z.enum(["soap", "libre"]), passages: z.array(s(80)).max(50),
    scripture: s(20000), observation: s(20000), application: s(20000), prayer: s(20000), free: s(50000), resolutions: s(20000),
    favorite: z.boolean(), updatedAt: iso,
  })).max(5000),
  plans: z.array(z.object({ planSlug: s(120), startedOn: s(10), completed: z.array(z.number().int().min(1).max(3650)).max(3650), reminders: z.boolean() })).max(100),
  history: z.array(z.object({ href: s(300), label: s(120), at: iso })).max(100),
  customPlans: z.array(z.object({
    id: s(60), slug: s(120), title: s(200), description: s(1000),
    days: z.array(z.object({ day: z.number().int().min(1).max(3650), readings: z.array(s(80)).max(30) })).max(3650),
  })).max(50),
});

export type SyncStore = z.infer<typeof storeSchema>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const asUuid = (id: string) => (UUID.test(id) ? id : crypto.randomUUID());

function splitKey(key: string) {
  const [osis, ch, v] = key.split(".");
  const book = bookByOsis(osis);
  return book && Number(ch) && Number(v) ? { bookId: book.order, chapter: Number(ch), verse: Number(v) } : null;
}
const keyOf = (bookId: number, chapter: number, verse: number) => `${BOOKS[bookId - 1]?.osis}.${chapter}.${verse}`;
const toIso = (d: unknown) => (d instanceof Date ? d.toISOString() : String(d ?? ""));

export async function loadPersonal(userId: string): Promise<SyncStore> {
  return withUser(userId, async (c) => {
    const q = async (sql: string, p: unknown[] = []) => (await c.query(sql, p)).rows;
    const [notes, favs, lists, items, meds, plans, progress, history] = await Promise.all([
      q("select * from user_notes order by updated_at desc"),
      q("select * from favorites where entity = 'verse' order by created_at desc"),
      q("select * from memorization_lists order by created_at"),
      q(`select i.*, p.ease, p.interval_days, p.repetitions, p.lapses, p.level, p.due_at
         from memorization_list_items i join memorization_lists l on l.id = i.list_id
         left join memorization_progress p on p.item_id = i.id order by i.created_at`),
      q("select * from user_meditations order by meditated_on desc, updated_at desc"),
      q(`select p.*, coalesce((select json_agg(json_build_object('day', d.day, 'readings', d.readings) order by d.day)
           from reading_plan_days d where d.plan_id = p.id), '[]') days
         from reading_plans p where p.owner_id = $1`, [userId]),
      q("select r.*, p.slug from user_reading_progress r join reading_plans p on p.id = r.plan_id"),
      q("select * from user_history order by viewed_at desc limit 30"),
    ]);
    const listKey = new Map(lists.map((l) => [l.id, l.client_key ?? l.id]));
    return {
      highlights: notes.filter((n) => n.highlight_color).map((n) => ({ key: keyOf(n.book_id, n.chapter, n.verse), color: n.highlight_color })),
      notes: notes.filter((n) => n.body).map((n) => ({ key: keyOf(n.book_id, n.chapter, n.verse), ref: n.ref_label ?? "", body: n.body, updatedAt: toIso(n.updated_at) })),
      favorites: favs.map((f) => ({ key: f.entity_key, ref: f.label ?? f.entity_key, text: f.excerpt ?? "", addedAt: toIso(f.created_at) })),
      memoLists: lists.length ? lists.map((l) => ({ id: l.client_key ?? l.id, name: l.name })) : [{ id: "default", name: "Mes versets" }],
      memoItems: items.map((i) => ({
        id: i.id, listId: listKey.get(i.list_id) ?? "default", ref: i.ref_label ?? "", href: i.href ?? "/bible", text: i.text ?? "",
        card: { ease: Number(i.ease ?? 2.5), intervalDays: i.interval_days ?? 0, repetitions: i.repetitions ?? 0, lapses: i.lapses ?? 0, dueAt: toIso(i.due_at ?? new Date()), level: i.level ?? "nouveau" },
      })),
      meditations: meds.map((m) => ({
        id: m.id, title: m.title, date: toIso(m.meditated_on).slice(0, 10), mode: m.mode, passages: m.passages ?? [],
        scripture: m.scripture ?? "", observation: m.observation ?? "", application: m.application ?? "", prayer: m.prayer ?? "",
        free: m.free_text ?? "", resolutions: m.resolutions ?? "", favorite: m.is_favorite, updatedAt: toIso(m.updated_at),
      })),
      plans: progress.map((r) => ({ planSlug: r.slug, startedOn: toIso(r.started_on).slice(0, 10), completed: r.completed_days ?? [], reminders: r.reminders })),
      history: history.map((h) => ({ href: h.href, label: h.label, at: toIso(h.viewed_at) })),
      customPlans: plans.map((p) => ({ id: p.id, slug: p.slug, title: p.title, description: p.description, days: p.days })),
    };
  });
}

/** Remplace l'état serveur de l'utilisateur par celui envoyé (après fusion côté client).
 *  Une requête par table (jsonb_to_recordset) pour limiter les allers-retours. */
export async function savePersonal(userId: string, data: SyncStore): Promise<void> {
  const now = new Date().toISOString();
  const J = (v: unknown) => JSON.stringify(v);

  // Notes et surlignages fusionnés par verset
  const merged = new Map<string, { color?: string; body?: string; ref?: string }>();
  for (const h of data.highlights) merged.set(h.key, { ...merged.get(h.key), color: h.color });
  for (const n of data.notes) merged.set(n.key, { ...merged.get(n.key), body: n.body, ref: n.ref });
  const notes = [...merged].flatMap(([key, v]) => {
    const k = splitKey(key);
    return k ? [{ book_id: k.bookId, chapter: k.chapter, verse: k.verse, body: v.body ?? "", highlight_color: v.color || null, ref_label: v.ref ?? null }] : [];
  });

  const lists = (data.memoLists.length ? data.memoLists : [{ id: "default", name: "Mes versets" }]).map((l) => ({ id: crypto.randomUUID(), client_key: l.id, name: l.name }));
  const listIds = new Map(lists.map((l) => [l.client_key, l.id]));
  const items = data.memoItems.flatMap((i) => {
    const ref = parseRef(i.ref);
    const listId = listIds.get(i.listId) ?? lists[0].id;
    if (!ref || !ref.verseStart) return [];
    return [{ id: asUuid(i.id), list_id: listId, book_id: bookByOsis(ref.book)!.order, chapter: ref.chapter, verse_start: ref.verseStart, verse_end: ref.verseEnd ?? null,
      ref_label: i.ref, text: i.text, href: i.href, ease: i.card.ease, interval_days: i.card.intervalDays, repetitions: i.card.repetitions,
      lapses: i.card.lapses, level: i.card.level, due_at: i.card.dueAt }];
  });

  const plans = data.customPlans.map((p) => ({ id: asUuid(p.id), slug: p.slug.startsWith("perso-") ? p.slug : `perso-${p.slug}`, title: p.title, description: p.description, days: p.days }));
  const planDays = plans.flatMap((p) => p.days.map((d) => ({ plan_id: p.id, day: d.day, readings: d.readings })));

  await withUser(userId, async (c) => {
    await c.query("delete from user_notes where user_id = $1", [userId]);
    await c.query(`insert into user_notes (user_id, book_id, chapter, verse, body, highlight_color, ref_label)
      select $1, book_id, chapter, verse, body, highlight_color, ref_label
      from jsonb_to_recordset($2::jsonb) as x(book_id smallint, chapter smallint, verse smallint, body text, highlight_color text, ref_label text)
      on conflict (user_id, book_id, chapter, verse) do nothing`, [userId, J(notes)]);

    await c.query("delete from favorites where user_id = $1 and entity = 'verse'", [userId]);
    await c.query(`insert into favorites (user_id, entity, entity_key, label, excerpt, created_at)
      select $1, 'verse', key, ref, text, coalesce(nullif("addedAt", '')::timestamptz, now())
      from jsonb_to_recordset($2::jsonb) as x(key text, ref text, text text, "addedAt" text)
      on conflict (user_id, entity, entity_key) do nothing`, [userId, J(data.favorites)]);

    await c.query("delete from memorization_lists where user_id = $1", [userId]); // éléments et progression en cascade
    await c.query(`insert into memorization_lists (id, user_id, name, client_key)
      select id, $1, name, client_key from jsonb_to_recordset($2::jsonb) as x(id uuid, name text, client_key text)`, [userId, J(lists)]);
    await c.query(`insert into memorization_list_items (id, list_id, book_id, chapter, verse_start, verse_end, ref_label, text, href)
      select id, list_id, book_id, chapter, verse_start, verse_end, ref_label, text, href
      from jsonb_to_recordset($1::jsonb) as x(id uuid, list_id uuid, book_id smallint, chapter smallint, verse_start smallint, verse_end smallint, ref_label text, text text, href text)
      on conflict (id) do nothing`, [J(items)]);
    await c.query(`insert into memorization_progress (item_id, user_id, ease, interval_days, repetitions, lapses, level, due_at)
      select id, $1, ease, interval_days, repetitions, lapses, level::mastery_level, due_at
      from jsonb_to_recordset($2::jsonb) as x(id uuid, ease numeric, interval_days int, repetitions int, lapses int, level text, due_at timestamptz)
      on conflict (item_id) do nothing`, [userId, J(items)]);

    await c.query("delete from user_meditations where user_id = $1", [userId]);
    await c.query(`insert into user_meditations (id, user_id, title, meditated_on, mode, passages, scripture, observation, application, prayer, free_text, resolutions, is_favorite, updated_at)
      select id, $1, title, date, mode, passages, scripture, observation, application, prayer, free, resolutions, favorite, coalesce(nullif("updatedAt", '')::timestamptz, now())
      from jsonb_to_recordset($2::jsonb) as x(id uuid, title text, date date, mode text, passages jsonb, scripture text, observation text,
        application text, prayer text, free text, resolutions text, favorite boolean, "updatedAt" text)
      on conflict (id) do nothing`,
      [userId, J(data.meditations.map((m) => ({ ...m, id: asUuid(m.id), date: /^\d{4}-\d{2}-\d{2}$/.test(m.date) ? m.date : now.slice(0, 10) })))]);

    await c.query("delete from user_reading_progress where user_id = $1", [userId]);
    await c.query("delete from reading_plans where owner_id = $1", [userId]);
    await c.query(`insert into reading_plans (id, slug, title, description, owner_id, total_days, is_official)
      select id, slug, title, description, $1, greatest(1, jsonb_array_length(days)), false
      from jsonb_to_recordset($2::jsonb) as x(id uuid, slug text, title text, description text, days jsonb)
      on conflict (slug) do nothing`, [userId, J(plans)]);
    await c.query(`insert into reading_plan_days (plan_id, day, readings)
      select plan_id, day, readings from jsonb_to_recordset($1::jsonb) as x(plan_id uuid, day int, readings jsonb)
      where exists (select 1 from reading_plans p where p.id = x.plan_id)
      on conflict (plan_id, day) do nothing`, [J(planDays)]);
    await c.query(`insert into user_reading_progress (user_id, plan_id, started_on, completed_days, reminders)
      select $1, p.id, x."startedOn"::date, array(select jsonb_array_elements_text(x.completed)::int), x.reminders
      from jsonb_to_recordset($2::jsonb) as x("planSlug" text, "startedOn" text, completed jsonb, reminders boolean)
      join reading_plans p on p.slug = x."planSlug" and (p.owner_id is null or p.owner_id = $1)
      on conflict (user_id, plan_id) do nothing`, [userId, J(data.plans)]);

    await c.query("delete from user_history where user_id = $1", [userId]);
    await c.query(`insert into user_history (user_id, href, label, viewed_at)
      select $1, href, label, coalesce(nullif(at, '')::timestamptz, now()) from jsonb_to_recordset($2::jsonb) as x(href text, label text, at text)
      on conflict (user_id, href) do nothing`, [userId, J(data.history.slice(0, 30))]);
  });
}

export type { Store };
