import "server-only";
import { BOOKS, bookByOsis, findBook, type BibleBook } from "@/lib/bible/books";
import { listTeaching } from "./data";
import { rich, segments } from "./rich";
import {
  BOOK_SECTIONS, GROUP_COLORS, GROUP_SECTIONS, GROUPS, groupBooks, groupOf, LEVELS, MODULE,
  type BibleContent, type BookContent, type CharterContent, type Group, type GroupContent, type TeachingEntry, type TestamentContent, type ThemeContent,
} from "./structure";

// Vues JSON du module pour l'application (textes pré-découpés, références reconnues).

const bookRef = (b: BibleBook, has: boolean) => ({ osis: b.osis, slug: b.slug, name: b.name, chapters: b.chapters, hasSheet: has });
const groupRef = (g: Group) => ({ key: g.key, name: g.name, testament: g.testament, color: GROUP_COLORS[g.key], count: g.to - g.from + 1 });

export async function overviewView() {
  const all = await listTeaching();
  const get = <C,>(kind: string, key: string) => all.find((e) => e.kind === kind && e.key === key) as TeachingEntry<C> | undefined;
  const sheets = new Set(all.filter((e) => e.kind === "livre").map((e) => e.key));
  const bible = get<BibleContent>("bible", "bible");
  const charter = get<CharterContent>("charte", "charte");
  return {
    module: MODULE,
    levels: LEVELS.map((l) => ({ n: l.n, title: l.title, text: l.text })),
    bible: bible && {
      title: bible.title, subtitle: bible.subtitle, summary: rich(bible.summary), conclusion: bible.content.conclusion ?? "",
      refs: (bible.content.refs ?? []).map((r) => segments(r)[0]), axes: (bible.content.axes ?? []).map((a) => ({ ...a, development: rich(a.development ?? "") })),
      testamentsNote: bible.content.testamentsNote ?? "", founding: rich(bible.content.foundingText ?? ""),
    },
    testaments: (["AT", "NT"] as const).map((k) => get<TestamentContent>("testament", k)).filter(Boolean).map((t) => ({
      key: t!.key, title: t!.title, subtitle: t!.subtitle, label: t!.content.label ?? "", summary: t!.summary, principles: t!.content.principles ?? [],
    })),
    groups: GROUPS.map((g) => ({ ...groupRef(g), dimension: get<GroupContent>("groupe", g.key)?.subtitle ?? "", books: groupBooks(g).map((b) => bookRef(b, sheets.has(b.osis))) })),
    themes: all.filter((e) => e.kind === "theme").map((t) => ({
      key: t.key, title: t.title, summary: rich(t.summary),
      items: ((t.content as ThemeContent).items ?? []).map((label) => { const b = findBook(label); return { label, osis: b?.osis ?? null }; }),
    })),
    charter: charter && {
      title: charter.title, subtitle: charter.subtitle, foundations: charter.content.foundations ?? [], distinctions: charter.content.distinctions ?? [], note: rich(charter.summary),
    },
  };
}

export async function bookSheetView(osis: string) {
  const book = bookByOsis(osis);
  if (!book) return null;
  const all = await listTeaching();
  const e = all.find((x) => x.kind === "livre" && x.key === osis) as TeachingEntry<BookContent> | undefined;
  const g = groupOf(book);
  const c = e?.content;
  const filled = BOOK_SECTIONS.filter((s) => c?.sections?.[s.key]?.trim());
  return {
    book: { ...bookRef(book, !!e), testament: book.testament },
    group: groupRef(g),
    sheet: e ? {
      subtitle: e.subtitle, summary: e.summary, centralIdea: c?.centralIdea ? segments(c.centralIdea) : [],
      sections: filled.map((s) => ({ key: s.key, n: BOOK_SECTIONS.indexOf(s) + 1, title: s.title, body: rich(c!.sections[s.key]) })),
      principles: (c?.principles ?? []).map((p) => ({ principle: p.principle, ref: segments(p.ref), teaching: segments(p.teaching) })),
      connections: (c?.connections ?? []).map((x) => ({ from: segments(x.from), to: segments(x.to), ref: segments(x.ref) })),
    } : null,
    pending: BOOK_SECTIONS.filter((s) => !filled.includes(s)).map((s) => ({ n: BOOK_SECTIONS.indexOf(s) + 1, title: s.title, hint: s.hint })),
    prev: BOOKS[book.order - 2] ? { osis: BOOKS[book.order - 2].osis, name: BOOKS[book.order - 2].name } : null,
    next: BOOKS[book.order] ? { osis: BOOKS[book.order].osis, name: BOOKS[book.order].name } : null,
  };
}

export async function groupView(key: string) {
  const g = GROUPS.find((x) => x.key === key);
  if (!g) return null;
  const all = await listTeaching();
  const e = all.find((x) => x.kind === "groupe" && x.key === key) as TeachingEntry<GroupContent> | undefined;
  const sheets = new Map(all.filter((x) => x.kind === "livre").map((x) => [x.key, x as TeachingEntry<BookContent>]));
  return {
    group: { ...groupRef(g), dimension: e?.subtitle ?? "", summary: rich(e?.summary ?? "") },
    books: groupBooks(g).map((b) => ({ ...bookRef(b, sheets.has(b.osis)), subtitle: sheets.get(b.osis)?.subtitle ?? "" })),
    sections: GROUP_SECTIONS.filter((s) => e?.content.sections?.[s.key]?.trim()).map((s) => ({ key: s.key, title: s.title, body: rich(e!.content.sections[s.key]) })),
  };
}
