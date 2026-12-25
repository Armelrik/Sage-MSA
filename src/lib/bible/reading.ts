import { BOOKS, bookByOsis } from "./books";
import { VERSIONS } from "./text";

// Chapitres lus, par traduction (partagé site / serveur) : version → livre OSIS → chapitres.
export type ReadMap = Record<string, Record<string, number[]>>;

/** Une couleur par traduction, identique sur le site et dans l'application. */
export const READ_COLORS: Record<string, string> = {
  lsg: "#2454B5", martin: "#7043B5", darby: "#0F8A5F", kjf: "#C98A0B", neg: "#C2417A", s21: "#0E7C93",
};
export const readColor = (version: string) => READ_COLORS[version] ?? "#64748B";

export const readVersions = () => VERSIONS.filter((v) => v.licensed);

export function isRead(m: ReadMap, version: string, osis: string, chapter: number) {
  return m[version]?.[osis]?.includes(chapter) ?? false;
}

/** Traductions dans lesquelles ce chapitre a été lu. */
export function readIn(m: ReadMap, osis: string, chapter: number): string[] {
  return Object.keys(m).filter((v) => m[v][osis]?.includes(chapter));
}

export function withRead(m: ReadMap, version: string, osis: string, chapter: number, read: boolean): ReadMap {
  const cur = new Set(m[version]?.[osis] ?? []);
  if (read) cur.add(chapter); else cur.delete(chapter);
  const books = { ...(m[version] ?? {}), [osis]: [...cur].sort((a, b) => a - b) };
  if (!books[osis].length) delete books[osis];
  const next = { ...m, [version]: books };
  if (!Object.keys(books).length) delete next[version];
  return next;
}

export function mergeReads(a: ReadMap, b: ReadMap): ReadMap {
  let out = a;
  for (const [v, books] of Object.entries(b)) for (const [osis, chs] of Object.entries(books)) for (const c of chs) out = withRead(out, v, osis, c, true);
  return out;
}

/** Garde uniquement des entrées valides (traduction connue, livre et chapitre existants). */
export function cleanReads(m: unknown): ReadMap {
  const out: ReadMap = {};
  if (!m || typeof m !== "object") return out;
  for (const [v, books] of Object.entries(m as Record<string, unknown>)) {
    if (!VERSIONS.some((x) => x.code === v) || !books || typeof books !== "object") continue;
    for (const [osis, chs] of Object.entries(books as Record<string, unknown>)) {
      const b = bookByOsis(osis);
      if (!b || !Array.isArray(chs)) continue;
      const ok = [...new Set(chs.filter((c): c is number => Number.isInteger(c) && c >= 1 && c <= b.chapters))].sort((x, y) => x - y);
      if (ok.length) (out[v] ??= {})[osis] = ok;
    }
  }
  return out;
}

export const countRead = (m: ReadMap, version: string, osis?: string) =>
  osis ? m[version]?.[osis]?.length ?? 0 : Object.values(m[version] ?? {}).reduce((n, c) => n + c.length, 0);

export const TOTAL_CHAPTERS = BOOKS.reduce((n, b) => n + b.chapters, 0);

/** Premier chapitre non lu d'un livre dans une traduction (1 si tout est lu). */
export function nextUnread(m: ReadMap, version: string, osis: string): number {
  const b = bookByOsis(osis);
  const read = new Set(m[version]?.[osis] ?? []);
  for (let c = 1; c <= (b?.chapters ?? 1); c++) if (!read.has(c)) return c;
  return 1;
}
