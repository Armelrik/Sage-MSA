import "server-only";
import { cache } from "react";
import type { PoolClient } from "pg";
import { asVisitor, hasDatabase, withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";
import { BOOKS, bookByOsis } from "@/lib/bible/books";
import { formatRef, refsOverlapChapter } from "@/lib/bible/refs";
import { getChapterSample, type VerseLine } from "@/lib/bible/text";
import { canTransition, type Role } from "@/lib/permissions";
import type {
  AppNotification, Book, Category, Church, MagazineIssue, MsaEvent, NewsArticle, NewsCategory,
  ReadingPlan, Speaker, Testimony, TestimonyStatus, VideoClip, VerseRef,
} from "@/lib/types";
import * as seed from "./seed";
import { officialPlans } from "@/lib/plans";

// Couche d'accès aux données. Chaque fonction lit Neon si DATABASE_URL est
// défini, sinon les données de démonstration. Les composants ne connaissent
// que ces fonctions et les types métier.

const db = hasDatabase;
const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : d ? String(d) : undefined);

// ---------------------------------------------------------------- Mappers
const bookOsis = (id: number) => BOOKS[id - 1]?.osis ?? "Gen";

function mapChurch(r: Record<string, unknown>): Church {
  return { id: r.id as string, slug: r.slug as string, name: r.name as string, country: r.country as string, city: r.city as string, description: r.description as string, isMain: r.is_main as boolean };
}
function mapSpeaker(r: Record<string, unknown>): Speaker {
  return { id: r.id as string, slug: r.slug as string, name: r.name as string, role: r.role as string, ministry: r.ministry as string, country: (r.country as string) ?? "", bio: r.bio as string, photo: (r.photo_url as string) ?? undefined };
}
function mapEvent(r: Record<string, unknown>): MsaEvent {
  return {
    id: r.id as string, slug: r.slug as string, name: r.name as string, series: (r.series as string) ?? undefined, theme: (r.theme as string) ?? undefined,
    type: r.type as MsaEvent["type"], description: r.description as string, startsAt: iso(r.starts_at)!, endsAt: iso(r.ends_at),
    city: r.city as string, country: r.country as string, venue: r.venue as string, churchId: (r.church_id as string) ?? undefined,
    speakerIds: (r.speaker_ids as string[]) ?? [], poster: (r.poster_url as string) ?? undefined, status: r.status as MsaEvent["status"],
    externalOrganizer: (r.external_organizer as string) ?? undefined, featured: Boolean(r.featured),
    registrationOpen: Boolean(r.registration_open), capacity: (r.capacity as number | null) ?? undefined,
    maxSeats: (r.max_seats as number | null) ?? 5, seatsTaken: Number(r.seats_taken ?? 0),
  };
}
function mapClip(r: Record<string, unknown>): VideoClip {
  return {
    id: r.id as string, slug: r.slug as string, title: r.title as string, description: r.description as string, kind: r.kind as VideoClip["kind"],
    platform: r.platform as VideoClip["platform"], sourceUrl: r.url as string, startSeconds: r.start_seconds as number,
    endSeconds: (r.end_seconds as number) ?? undefined, isFullVideo: r.is_full_video as boolean, cover: (r.cover_url as string) ?? "/images/programmes/verites-profondes-presence.jpg",
    eventId: (r.event_id as string) ?? undefined, speakerId: (r.speaker_id as string) ?? undefined, churchId: (r.church_id as string) ?? undefined,
    date: (iso(r.recorded_on) ?? iso(r.created_at))?.slice(0, 10) ?? "", verses: ((r.verses as { b: number; c: number; s: number; e: number | null }[]) ?? []).map((v) => ({ book: bookOsis(v.b), chapter: v.c, verseStart: v.s, verseEnd: v.e ?? undefined })),
    fullDuration: (r.full_duration as string | null) ?? undefined,
    audioUrl: (r.audio_url as string | null) ?? undefined,
  };
}
function mapTestimony(r: Record<string, unknown>): Testimony {
  const story = r.story as { paragraphs?: string[]; situation?: string; circonstances?: string; deroulement?: string; resultat?: string };
  return {
    id: r.id as string, slug: r.slug as string, title: r.title as string, summary: r.summary as string,
    story: story.paragraphs ?? [story.situation, story.circonstances, story.deroulement, story.resultat].filter(Boolean) as string[],
    categoryIds: (r.category_ids as string[]) ?? [], publicName: r.public_name as string, churchId: r.church_id as string,
    eventId: (r.event_id as string) ?? undefined, speakerId: (r.speaker_id as string) ?? undefined, eventDate: iso(r.event_date)?.slice(0, 10) ?? "",
    publishedAt: iso(r.published_at), status: r.status as TestimonyStatus, qualification: r.qualification as Testimony["qualification"],
    verses: ((r.verses as { b: number; c: number; s: number; e: number | null; a: string; n: string | null; v: string | null }[]) ?? []).map((v) => ({
      book: bookOsis(v.b), chapter: v.c, verseStart: v.s, verseEnd: v.e ?? undefined, version: v.v ?? "lsg", association: v.a as never, note: v.n ?? undefined,
    })),
    clipIds: (r.clip_ids as string[]) ?? [],
    featuredAt: iso(r.featured_at),
  };
}

const TESTIMONY_SELECT = `
  select t.*,
    coalesce((select array_agg(category_id) from testimony_categories tc where tc.testimony_id = t.id), '{}') as category_ids,
    coalesce((select array_agg(clip_id) from testimony_clip_relations r where r.testimony_id = t.id), '{}') as clip_ids,
    coalesce((select json_agg(json_build_object('b', v.book_id, 'c', v.chapter, 's', v.verse_start, 'e', v.verse_end, 'a', v.association, 'n', v.note, 'v', bv.code))
      from testimony_verses v left join bible_versions bv on bv.id = v.version_id where v.testimony_id = t.id), '[]') as verses
  from testimonies t`;

const CLIP_SELECT = `
  select c.*, s.url, s.platform,
    coalesce((select json_agg(json_build_object('b', v.book_id, 'c', v.chapter, 's', v.verse_start, 'e', v.verse_end))
      from sermon_verses v where v.clip_id = c.id), '[]') as verses
  from video_clips c join video_sources s on s.id = c.source_id`;

const EVENT_SELECT = `
  select e.*, coalesce((select array_agg(speaker_id) from event_speakers es where es.event_id = e.id), '{}') as speaker_ids,
    (select external_name from event_organizers o where o.event_id = e.id and o.external_name is not null limit 1) as external_organizer,
    event_seats_taken(e.id) as seats_taken
  from events e`;

const q = async <T>(fn: (c: PoolClient) => Promise<T>) => asVisitor(fn);

// ---------------------------------------------------------------- Réseau
export const getChurches = cache(async (): Promise<Church[]> =>
  db() ? q(async (c) => (await c.query("select * from churches order by is_main desc, name")).rows.map(mapChurch)) : seed.CHURCHES);

export async function getChurch(slug: string) {
  return (await getChurches()).find((c) => c.slug === slug || c.id === slug);
}

export const getSpeakers = cache(async (): Promise<Speaker[]> =>
  db() ? q(async (c) => (await c.query("select * from speakers order by name")).rows.map(mapSpeaker)) : seed.SPEAKERS);

export async function getSpeaker(slugOrId: string) {
  return (await getSpeakers()).find((s) => s.slug === slugOrId || s.id === slugOrId);
}

export const getEvents = cache(async (): Promise<MsaEvent[]> =>
  db() ? q(async (c) => (await c.query(`${EVENT_SELECT} order by starts_at desc`)).rows.map(mapEvent)) : seed.EVENTS);

export async function getEvent(slugOrId: string) {
  return (await getEvents()).find((e) => e.slug === slugOrId || e.id === slugOrId);
}

export async function getUpcomingEvents(now = new Date()): Promise<MsaEvent[]> {
  return (await getEvents())
    .filter((e) => new Date(e.endsAt ?? e.startsAt) >= now && e.status !== "annule")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export async function getFeaturedEvent(): Promise<MsaEvent> {
  const events = await getEvents();
  return events.find((e) => e.featured) ?? events.find((e) => e.slug === "pieces-presence-de-dieu-2") ?? events[0];
}

export const getCategories = cache(async (): Promise<Category[]> =>
  db() ? q(async (c) => (await c.query("select * from categories where active order by position, name")).rows as Category[]) : seed.CATEGORIES);

// ---------------------------------------------------------------- Témoignages
export type TestimonyFilters = { category?: string; church?: string; event?: string; speaker?: string; q?: string };

export const getPublishedTestimonies = cache(async (): Promise<Testimony[]> =>
  db()
    ? q(async (c) => (await c.query(`${TESTIMONY_SELECT} where t.status = 'publie' order by t.published_at desc`)).rows.map(mapTestimony))
    : seed.TESTIMONIES.filter((t) => t.status === "publie").sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")));

export async function getTestimonies(f: TestimonyFilters = {}): Promise<Testimony[]> {
  const [all, cats, churches] = await Promise.all([getPublishedTestimonies(), getCategories(), getChurches()]);
  const catId = f.category ? cats.find((c) => c.slug === f.category)?.id : undefined;
  const churchId = f.church ? churches.find((c) => c.slug === f.church)?.id : undefined;
  const needle = f.q ? normalize(f.q) : "";
  return all.filter(
    (t) =>
      (!f.category || (catId && t.categoryIds.includes(catId))) &&
      (!f.church || t.churchId === churchId) &&
      (!f.event || t.eventId === f.event) &&
      (!f.speaker || t.speakerId === f.speaker) &&
      (!needle || normalize(`${t.title} ${t.summary} ${t.story.join(" ")} ${t.verses.map(formatRef).join(" ")}`).includes(needle)),
  );
}

/** Le témoignage à la une : le dernier choisi par le comité, sinon le plus récent. */
export function featuredTestimony(list: Testimony[]): Testimony | undefined {
  return [...list].filter((t) => t.featuredAt).sort((a, b) => b.featuredAt!.localeCompare(a.featuredAt!))[0] ?? list[0];
}

/** Témoignages proches : même catégorie d'abord, puis même église, puis les plus récents. */
export function relatedTestimonies(t: Testimony, list: Testimony[], n = 3): Testimony[] {
  const score = (o: Testimony) => (o.categoryIds.some((c) => t.categoryIds.includes(c)) ? 2 : 0) + (o.churchId === t.churchId ? 1 : 0);
  return list.filter((o) => o.id !== t.id).map((o, i) => ({ o, s: score(o), i })).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, n).map((x) => x.o);
}

export async function getTestimony(slug: string): Promise<Testimony | undefined> {
  return (await getPublishedTestimonies()).find((t) => t.slug === slug);
}

export async function testimoniesForPassage(book: string, chapter: number) {
  return (await getPublishedTestimonies()).filter((t) => t.verses.some((v) => refsOverlapChapter(v, book, chapter)));
}

export async function testimoniesForClip(clipId: string) {
  return (await getPublishedTestimonies()).filter((t) => t.clipIds.includes(clipId));
}

// ---------------------------------------------------------------- Extraits
export const getClips = cache(async (): Promise<VideoClip[]> =>
  db() ? q(async (c) => (await c.query(`${CLIP_SELECT} where c.published order by c.recorded_on desc`)).rows.map(mapClip))
       : [...seed.CLIPS].sort((a, b) => b.date.localeCompare(a.date)));

export async function getClip(slug: string) {
  return (await getClips()).find((c) => c.slug === slug || c.id === slug);
}

export async function clipsForPassage(book: string, chapter: number) {
  const [clips, testimonies] = await Promise.all([getClips(), getPublishedTestimonies()]);
  const viaTestimonies = new Set(testimonies.filter((t) => t.verses.some((v) => refsOverlapChapter(v, book, chapter))).flatMap((t) => t.clipIds));
  return clips.filter((c) => c.verses.some((v) => refsOverlapChapter(v, book, chapter)) || viaTestimonies.has(c.id));
}

// ---------------------------------------------------------------- News & BDM
const NEWS_CATEGORY_LABELS: Record<NewsCategory, string> = {
  actualites: "Actualités MSA", annonces: "Annonces", vie_des_eglises: "Vie des églises", evenements: "Événements",
  communiques: "Communiqués officiels", enseignements: "Enseignements", ministere: "Informations du ministère", bdm: "BTB Mag",
};
export const newsCategoryLabel = (c: NewsCategory) => NEWS_CATEGORY_LABELS[c];
export const NEWS_CATEGORIES = Object.entries(NEWS_CATEGORY_LABELS).map(([slug, name]) => ({ slug: slug as NewsCategory, name }));

export const getNews = cache(async (): Promise<NewsArticle[]> => {
  if (!db()) return seed.NEWS.filter((n) => n.status === "publie").sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return q(async (c) =>
    (await c.query(`select a.*, nc.slug as category_slug from news_articles a left join news_categories nc on nc.id = a.category_id
                    where a.status = 'publie' order by a.published_at desc`)).rows.map((r) => ({
      id: r.id, slug: r.slug, title: r.title, subtitle: r.subtitle, body: String(r.body).split(/\n{2,}/), image: r.image_url ?? "/images/programmes/verites-profondes-presence.jpg",
      category: (r.category_slug ?? "actualites") as NewsCategory, author: r.author_label, publishedAt: iso(r.published_at)!, updatedAt: iso(r.updated_at),
      status: r.status, featured: r.featured, churchId: r.church_id ?? undefined, eventId: r.event_id ?? undefined,
    })));
});

export async function getArticle(slug: string) {
  return (await getNews()).find((n) => n.slug === slug);
}

export const getMagazine = cache(async (): Promise<MagazineIssue[]> =>
  db() ? q(async (c) => (await c.query("select * from magazine_publications order by published_on desc")).rows.map((r) => ({
    id: r.id, title: r.title, issue: r.issue_label, date: iso(r.published_on)!.slice(0, 10), description: r.description, cover: r.cover_url ?? undefined, url: r.external_url,
  }))) : seed.MAGAZINE);

// ---------------------------------------------------------------- Bibliothèque Sophos
function mapBook(r: Record<string, unknown>): Book {
  return {
    id: r.id as string, slug: r.slug as string, title: r.title as string, subtitle: r.subtitle as string, author: r.author as string,
    theme: r.theme as string, description: r.description as string, excerpt: r.excerpt as string,
    cover: (r.cover_url as string) ?? undefined, publishedOn: r.published_on ? iso(r.published_on as Date)!.slice(0, 10) : undefined,
    pages: (r.pages as number) ?? undefined, isbn: (r.isbn as string) ?? undefined, formats: (r.formats as Book["formats"]) ?? [],
    price: r.price as string, buyUrl: (r.buy_url as string) ?? undefined, readUrl: (r.read_url as string) ?? undefined, featured: Boolean(r.featured),
  };
}

/** Livres publiés de la bibliothèque Sophos (à la une d'abord, puis ordre choisi). */
export const getBooks = cache(async (): Promise<Book[]> =>
  db() ? q(async (c) => (await c.query(
    "select * from books where published order by featured desc, position, published_on desc nulls last, title")).rows.map(mapBook)) : seed.BOOKS);

export const getBook = cache(async (slug: string): Promise<Book | undefined> => (await getBooks()).find((b) => b.slug === slug));

// ---------------------------------------------------------------- Bible
export async function getChapter(version: string, book: string, chapter: number): Promise<{ verses: VerseLine[]; complete: boolean }> {
  if (db()) {
    const b = bookByOsis(book);
    if (b) {
      const rows = await q(async (c) => (await c.query(
        `select verse, text from bible_verses v join bible_versions bv on bv.id = v.version_id
         where bv.code = $1 and bv.licensed and v.book_id = $2 and v.chapter = $3 order by verse`, [version, b.order, chapter])).rows);
      if (rows.length) {
        // Chapitre complet si les versets sont contigus depuis le verset 1 (sinon : échantillon partiel)
        const complete = rows[0].verse === 1 && rows[rows.length - 1].verse === rows.length;
        return { verses: rows.map((r) => ({ verse: r.verse, text: r.text })), complete };
      }
    }
  }
  return { verses: getChapterSample(version, book, chapter), complete: false };
}

export async function getPassageText(version: string, ref: VerseRef): Promise<string | null> {
  const { verses } = await getChapter(version, ref.book, ref.chapter);
  const end = ref.verseEnd ?? ref.verseStart;
  const lines = verses.filter((v) => v.verse >= ref.verseStart && v.verse <= end);
  return lines.length ? lines.map((l) => l.text).join(" ") : null;
}

export async function searchBible(version: string, text: string, limit = 30): Promise<{ book: string; chapter: number; verse: number; text: string }[]> {
  const needle = normalize(text);
  if (!needle) return [];
  if (db()) {
    const rows = await q(async (c) => (await c.query(
      `select book_id, chapter, verse, text from bible_verses v join bible_versions bv on bv.id = v.version_id
       where bv.code = $1 and to_tsvector('french', text) @@ plainto_tsquery('french', $2)
       order by book_id, chapter, verse limit 1000`, [version, text])).rows);
    if (rows.length) {
      // La racinisation française confond certains mots (« foi » / « foie ») :
      // les versets contenant les mots exacts passent en premier, dans l'ordre biblique.
      const words = needle.split(/\s+/).filter(Boolean).map((w) => new RegExp(`(^|[^\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}])`, "u"));
      const exact = (t: string) => words.every((w) => w.test(normalize(t)));
      const sorted = [...rows.filter((r) => exact(r.text)), ...rows.filter((r) => !exact(r.text))];
      return sorted.slice(0, limit).map((r) => ({ book: bookOsis(r.book_id), chapter: r.chapter, verse: r.verse, text: r.text }));
    }
  }
  const { sampleChapters } = await import("@/lib/bible/text");
  return sampleChapters()
    .flatMap(({ book, chapter }) => getChapterSample(version, book, chapter).map((l) => ({ book, chapter, ...l })))
    .filter((l) => normalize(l.text).includes(needle))
    .slice(0, limit);
}

// ---------------------------------------------------------------- Plans de lecture
export function getReadingPlans(): ReadingPlan[] {
  return officialPlans();
}

// ---------------------------------------------------------------- Notifications
export async function getNotifications(session: Session | null): Promise<AppNotification[]> {
  if (!db() || session?.demo) return seed.NOTIFICATIONS;
  if (!session) return [];
  return withUser(session.userId, async (c) =>
    (await c.query("select * from notifications order by created_at desc limit 50")).rows.map((r) => ({
      id: r.id, kind: r.type_code, title: r.title, body: r.body, href: r.href, createdAt: iso(r.created_at)!, read: Boolean(r.read_at),
    })));
}

// ---------------------------------------------------------------- Soumission & modération
export type TestimonySubmission = {
  name: string; email: string; phone?: string; churchId: string; anonymous: boolean; publicName: string;
  eventId?: string; eventDate?: string; place?: string; speakerId?: string;
  title: string; situation: string; circonstances: string; deroulement: string; resultat: string; resultDate?: string;
  categoryIds: string[];
  verses: { book: string; chapter: number; verseStart: number; verseEnd?: number; version: string; association: string; note?: string }[];
  videoUrl?: string; videoStart?: number; videoEnd?: number;
  /** Fichiers déjà envoyés (stockés dans Neon, privés). */
  attachments?: { id: string; caption?: string }[];
  consentPublication: boolean; consentMedia: boolean; consentPrivacy: boolean;
  asDraft?: boolean;
};

export async function submitTestimony(s: TestimonySubmission, session: Session): Promise<{ id: string; slug: string; status: TestimonyStatus; persisted: boolean }> {
  const slug = `${slugify(s.title)}-${Math.random().toString(36).slice(2, 7)}`;
  const status: TestimonyStatus = s.asDraft ? "brouillon" : "soumis";
  if (!db() || session.demo) return { id: crypto.randomUUID(), slug, status, persisted: false };

  return withUser(session.userId, async (c) => {
    const isSensitive = s.categoryIds.length > 0 &&
      (await c.query("select 1 from categories where id = any($1) and slug in ('guerison','delivrance','fecondite')", [s.categoryIds])).rowCount! > 0;
    const { rows } = await c.query(
      `insert into testimonies (slug, title, summary, story, contributor_id, contributor_name, contributor_email, contributor_phone,
         public_name, is_anonymous, church_id, event_id, speaker_id, event_date, event_place, result_date, status, is_sensitive)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) returning id`,
      [slug, s.title, s.resultat.slice(0, 240), JSON.stringify({ situation: s.situation, circonstances: s.circonstances, deroulement: s.deroulement, resultat: s.resultat }),
       session.userId, s.name, s.email.toLowerCase(), s.phone || null, s.anonymous ? "Anonyme" : s.publicName, s.anonymous, s.churchId,
       s.eventId || null, s.speakerId || null, s.eventDate || null, s.place || null, s.resultDate || null, status, isSensitive]);
    const id = rows[0].id as string;
    for (const [i, cat] of s.categoryIds.entries())
      await c.query("insert into testimony_categories (testimony_id, category_id, is_primary) values ($1,$2,$3)", [id, cat, i === 0]);
    for (const v of s.verses) {
      const b = bookByOsis(v.book);
      if (!b) continue;
      await c.query(
        `insert into testimony_verses (testimony_id, book_id, chapter, verse_start, verse_end, version_id, association, note)
         values ($1,$2,$3,$4,$5,(select id from bible_versions where code = $6),$7,$8)`,
        [id, b.order, v.chapter, v.verseStart, v.verseEnd ?? null, v.version, v.association, v.note ?? null]);
    }
    await c.query(
      `insert into consent_records (testimony_id, user_id, publication, media_usage, public_name_choice, privacy_policy_version)
       values ($1,$2,$3,$4,$5,'2026-12')`,
      [id, session.userId, s.consentPublication, s.consentMedia, s.anonymous ? "anonyme" : s.publicName]);
    for (const a of s.attachments ?? [])
      await c.query(
        `insert into testimony_media (testimony_id, media_id, caption)
         select $1, m.id, $3 from media_assets m where m.id = $2 and m.uploaded_by = $4 and m.purpose = 'testimony'`,
        [id, a.id, a.caption?.slice(0, 200) || null, session.userId]);
    if (s.videoUrl) {
      // La proposition de minutage est conservée pour le responsable média.
      await c.query("insert into audit_logs (actor_id, action, entity, entity_id, data) values ($1,'clip.proposed','testimony',$2,$3)",
        [session.userId, id, JSON.stringify({ url: s.videoUrl, start: s.videoStart, end: s.videoEnd })]);
    }
    return { id, slug, status, persisted: true };
  });
}

export type QueueItem = Pick<Testimony, "id" | "slug" | "title" | "summary" | "publicName" | "churchId" | "status" | "eventDate" | "verses" | "featuredAt"> & { submittedAt?: string };

export async function getModerationQueue(session: Session): Promise<QueueItem[]> {
  if (!db() || session.demo) return seed.TESTIMONIES.map((t) => ({ ...t, submittedAt: t.publishedAt ?? t.eventDate }));
  return withUser(session.userId, async (c) =>
    (await c.query(`${TESTIMONY_SELECT} order by coalesce(t.submitted_at, t.created_at) desc limit 200`)).rows.map((r) => ({ ...mapTestimony(r), submittedAt: iso(r.submitted_at) })));
}

export async function transitionTestimony(session: Session, id: string, to: TestimonyStatus, comment?: string): Promise<{ ok: boolean; error?: string }> {
  if (!db() || session.demo) {
    const t = seed.TESTIMONIES.find((x) => x.id === id);
    if (!t) return { ok: false, error: "Témoignage introuvable" };
    if (!canTransition(t.status, to, { roles: session.roles as Role[], isOwner: false })) return { ok: false, error: "Transition non autorisée pour votre rôle" };
    return { ok: true };
  }
  try {
    await withUser(session.userId, async (c) => {
      await c.query("select set_config('app.moderation_comment', $1, true)", [comment ?? ""]);
      const r = await c.query("update testimonies set status = $2 where id = $1", [id, to]);
      if (r.rowCount === 0) throw new Error("Témoignage introuvable ou non autorisé");
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Erreur" };
  }
}

/** Le comité met un témoignage publié à la une, ou l'en retire. */
export async function featureTestimony(session: Session, id: string, on: boolean): Promise<{ ok: boolean; error?: string }> {
  if (!db() || session.demo) return { ok: false, error: "Indisponible en démonstration" };
  try {
    const r = await withUser(session.userId, (c) => c.query(
      "update testimonies set featured_at = case when $2 then now() else null end where id = $1 and status = 'publie'", [id, on]));
    return r.rowCount ? { ok: true } : { ok: false, error: "Seul un témoignage publié peut être mis à la une." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Erreur" };
  }
}

export async function getMySubmissions(session: Session): Promise<QueueItem[]> {
  if (!db() || session.demo) return seed.TESTIMONIES.filter((t) => t.status !== "publie").map((t) => ({ ...t }));
  return withUser(session.userId, async (c) =>
    (await c.query(`${TESTIMONY_SELECT} where t.contributor_id = $1 order by t.created_at desc`, [session.userId])).rows.map(mapTestimony));
}

// ---------------------------------------------------------------- Tableau de bord
export async function getDashboardStats(session: Session) {
  if (!db() || session.demo) {
    const t = seed.TESTIMONIES;
    return {
      testimonies: t.length, pending: t.filter((x) => !["publie", "rejete", "archive"].includes(x.status)).length,
      published: t.filter((x) => x.status === "publie").length, clips: seed.CLIPS.length, events: seed.EVENTS.length,
      churches: seed.CHURCHES.length, members: 0, news: seed.NEWS.length, views: 0, shares: 0,
    };
  }
  return withUser(session.userId, async (c) => {
    const { rows } = await c.query(`select
      (select count(*) from testimonies) testimonies,
      (select count(*) from testimonies where status in ('soumis','en_verification','complement_demande','en_attente_decision','valide')) pending,
      (select count(*) from testimonies where status = 'publie') published,
      (select count(*) from video_clips) clips, (select count(*) from events) events, (select count(*) from churches) churches,
      (select count(*) from user_profiles) members, (select count(*) from news_articles) news,
      (select count(*) from view_events) views, (select count(*) from share_events) shares`);
    return Object.fromEntries(Object.entries(rows[0]).map(([k, v]) => [k, Number(v)])) as Record<string, number>;
  });
}

// ---------------------------------------------------------------- Recherche globale
export async function globalSearch(text: string) {
  const needle = normalize(text);
  const [testimonies, clips, news, events, speakers, churches, verses] = await Promise.all([
    getTestimonies({ q: text }),
    getClips(),
    getNews(),
    getEvents(),
    getSpeakers(),
    getChurches(),
    searchBible("lsg", text, 10),
  ]);
  const match = (s: string) => !needle || normalize(s).includes(needle);
  return {
    testimonies,
    clips: clips.filter((c) => match(`${c.title} ${c.description}`)),
    news: news.filter((n) => match(`${n.title} ${n.subtitle} ${n.body.join(" ")}`)),
    events: events.filter((e) => match(`${e.name} ${e.theme ?? ""} ${e.series ?? ""} ${e.city}`)),
    speakers: speakers.filter((s) => match(`${s.name} ${s.ministry}`)),
    churches: churches.filter((c) => match(`${c.name} ${c.city} ${c.country}`)),
    verses,
  };
}

// ---------------------------------------------------------------- Utilitaires
export function normalize(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function slugify(s: string) {
  return normalize(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "temoignage";
}

export { seed };
