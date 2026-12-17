import type { VerseRef } from "@/lib/types";
import { bookByOsis, findBook } from "./books";

/**
 * Analyse une référence en français : « Marc 5:34 », « Ésaïe 43:18-19 »,
 * « 1 Samuel 1.27 », « Jean 11 ». Retourne null si invalide.
 */
export function parseRef(input: string): VerseRef | null {
  const m = input.trim().match(/^(.+?)\s+(\d{1,3})(?:\s*[:.,]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?)?$/);
  if (!m) return null;
  const book = findBook(m[1]);
  if (!book) return null;
  const chapter = Number(m[2]);
  if (chapter < 1 || chapter > book.chapters) return null;
  const verseStart = m[3] ? Number(m[3]) : 1;
  const verseEnd = m[4] ? Number(m[4]) : undefined;
  if (verseStart < 1 || (verseEnd !== undefined && verseEnd < verseStart)) return null;
  const ref: VerseRef = { book: book.osis, chapter, verseStart };
  if (!m[3]) return { ...ref, verseStart: 0 }; // chapitre entier
  if (verseEnd !== undefined && verseEnd !== verseStart) ref.verseEnd = verseEnd;
  return ref;
}

export function formatRef(ref: VerseRef): string {
  const book = bookByOsis(ref.book);
  const name = book?.name ?? ref.book;
  if (!ref.verseStart) return `${name} ${ref.chapter}`;
  const range = ref.verseEnd && ref.verseEnd !== ref.verseStart ? `${ref.verseStart}-${ref.verseEnd}` : `${ref.verseStart}`;
  return `${name} ${ref.chapter}:${range}`;
}

/** Lien vers le lecteur biblique, avec ancre sur le premier verset. */
export function refHref(ref: VerseRef, version?: string): string {
  const book = bookByOsis(ref.book);
  const params = new URLSearchParams();
  if (version) params.set("v", version);
  if (ref.verseStart) params.set("hl", ref.verseEnd ? `${ref.verseStart}-${ref.verseEnd}` : String(ref.verseStart));
  const qs = params.toString();
  return `/bible/${book?.slug ?? ref.book}/${ref.chapter}${qs ? `?${qs}` : ""}${ref.verseStart ? `#v${ref.verseStart}` : ""}`;
}

/** Clé canonique stable, ex. "Mark.5.34" — identique pour toutes les traductions. */
export function verseKey(book: string, chapter: number, verse: number): string {
  return `${book}.${chapter}.${verse}`;
}

/** Vrai si le verset (book, chapter, verse) est couvert par la référence. */
export function refContains(ref: VerseRef, book: string, chapter: number, verse: number): boolean {
  if (ref.book !== book || ref.chapter !== chapter) return false;
  if (!ref.verseStart) return true;
  return verse >= ref.verseStart && verse <= (ref.verseEnd ?? ref.verseStart);
}

export function refsOverlapChapter(ref: VerseRef, book: string, chapter: number): boolean {
  return ref.book === book && ref.chapter === chapter;
}
