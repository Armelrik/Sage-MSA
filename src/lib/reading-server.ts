import "server-only";
import { withUser } from "@/lib/db";
import { BOOKS, bookByOsis } from "@/lib/bible/books";
import { VERSIONS } from "@/lib/bible/text";
import { cleanReads, type ReadMap } from "@/lib/bible/reading";
import type { Session } from "@/lib/auth";

// Chapitres lus d'un membre (table bible_chapter_reads, RLS propriétaire).

export async function loadReads(session: Session): Promise<ReadMap> {
  const rows = await withUser(session.userId, async (c) =>
    (await c.query<{ version: string; book_id: number; chapters: number[] }>(
      "select version, book_id, array_agg(chapter order by chapter) chapters from bible_chapter_reads group by version, book_id")).rows);
  const out: ReadMap = {};
  for (const r of rows) {
    const osis = BOOKS[r.book_id - 1]?.osis;
    if (osis) (out[r.version] ??= {})[osis] = r.chapters;
  }
  return out;
}

export class ReadError extends Error {}

export async function setChapterRead(session: Session, input: { version: unknown; book: unknown; chapter: unknown; read: unknown }) {
  const book = bookByOsis(String(input.book ?? ""));
  const chapter = Number(input.chapter);
  const version = String(input.version ?? "");
  if (!VERSIONS.some((v) => v.code === version) || !book || !Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters) throw new ReadError("Chapitre inconnu.");
  await withUser(session.userId, (c) => input.read === false
    ? c.query("delete from bible_chapter_reads where user_id = $1 and version = $2 and book_id = $3 and chapter = $4", [session.userId, version, book.order, chapter])
    : c.query("insert into bible_chapter_reads (user_id, version, book_id, chapter) values ($1, $2, $3, $4) on conflict do nothing", [session.userId, version, book.order, chapter]));
}

/** Ajoute des chapitres lus (lecture faite avant la connexion, sur cet appareil). */
export async function importReads(session: Session, raw: unknown): Promise<void> {
  const m = cleanReads(raw);
  const rows = Object.entries(m).flatMap(([version, books]) => Object.entries(books).flatMap(([osis, chs]) =>
    chs.map((chapter) => ({ version, book_id: bookByOsis(osis)!.order, chapter }))));
  if (!rows.length) return;
  await withUser(session.userId, (c) => c.query(
    `insert into bible_chapter_reads (user_id, version, book_id, chapter)
     select $1, version, book_id, chapter from jsonb_to_recordset($2::jsonb) as x(version text, book_id smallint, chapter smallint)
     on conflict do nothing`, [session.userId, JSON.stringify(rows.slice(0, 10000))]));
}
