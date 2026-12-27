import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, PlayCircle, Users } from "lucide-react";
import { BOOKS, bookBySlug } from "@/lib/bible/books";
import { VERSIONS, versionByCode } from "@/lib/bible/text";
import { clipsForPassage, getChapter, testimoniesForPassage } from "@/lib/data";
import { VerseReader } from "@/components/bible/VerseReader";
import { ChapterPicker } from "@/components/bible/ChapterPicker";
import { BibleSearchBox } from "@/components/bible/BibleSearchBox";
import { ReadingTracker } from "@/components/bible/ReadingTracker";
import { getTeaching } from "@/lib/teaching/data";
import { GROUP_COLORS, groupOf, type BookContent } from "@/lib/teaching/structure";

type Props = { params: Promise<{ book: string; chapter: string }>; searchParams: Promise<{ v?: string; compare?: string; hl?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { book, chapter } = await params;
  const b = bookBySlug(book);
  return b ? { title: `${b.name} ${chapter} — Bible`, description: `Lire ${b.name} chapitre ${chapter} (Louis Segond 1910) sur Sage MSA.` } : {};
}

function neighbour(bookIndex: number, chapter: number, dir: 1 | -1) {
  const b = BOOKS[bookIndex];
  if (dir === 1) {
    if (chapter < b.chapters) return { book: b, chapter: chapter + 1 };
    const n = BOOKS[bookIndex + 1];
    return n ? { book: n, chapter: 1 } : null;
  }
  if (chapter > 1) return { book: b, chapter: chapter - 1 };
  const p = BOOKS[bookIndex - 1];
  return p ? { book: p, chapter: p.chapters } : null;
}

export default async function ChapterPage({ params, searchParams }: Props) {
  const [{ book: bookSlug, chapter: chStr }, sp] = await Promise.all([params, searchParams]);
  const book = bookBySlug(bookSlug);
  const chapter = Number(chStr);
  if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters) notFound();

  const version = versionByCode(sp.v);
  const compare = sp.compare ? versionByCode(sp.compare) : null;
  const [main, other, testimonies, clips, sheet] = await Promise.all([
    getChapter(version.code, book.osis, chapter),
    compare && compare.code !== version.code ? getChapter(compare.code, book.osis, chapter) : Promise.resolve(null),
    testimoniesForPassage(book.osis, chapter),
    clipsForPassage(book.osis, chapter),
    getTeaching<BookContent>("livre", book.osis).catch(() => null),
  ]);
  const group = groupOf(book);

  const [hlStart, hlEnd] = (sp.hl ?? "").split("-").map(Number);
  const idx = BOOKS.indexOf(book);
  const prev = neighbour(idx, chapter, -1);
  const next = neighbour(idx, chapter, 1);
  const qs = (v: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries(v).filter(([, x]) => x) as [string, string][]);
    return p.toString() ? `?${p}` : "";
  };

  // Versets mentionnés dans des témoignages ou des extraits (pour les repérer dans le texte)
  const linked = new Set<number>();
  for (const t of testimonies) for (const v of t.verses) if (v.book === book.osis && v.chapter === chapter) for (let i = v.verseStart; i <= (v.verseEnd ?? v.verseStart); i++) linked.add(i);

  return (
    <div className="container-page grid gap-8 py-6 lg:grid-cols-[1fr_320px]">
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <ChapterPicker bookSlug={book.slug} chapter={chapter} version={version.code} compare={compare?.code} />
          <div className="ml-auto w-full sm:w-72"><BibleSearchBox dark={false} /></div>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-500">Traduction :</span>
          {VERSIONS.filter((v) => v.licensed).map((v) => (
            <Link key={v.code} href={`/bible/${book.slug}/${chapter}${qs({ v: v.code, compare: compare?.code })}`} className={`chip ${v.code === version.code ? "chip-on" : "chip-off"}`}>{v.short}</Link>
          ))}
          <span className="mx-2 h-5 w-px bg-slate-200" />
          <span className="text-slate-500">Comparer :</span>
          {VERSIONS.filter((v) => v.licensed && v.code !== version.code).map((v) => (
            <Link key={v.code} href={`/bible/${book.slug}/${chapter}${qs({ v: version.code, compare: compare?.code === v.code ? undefined : v.code })}`} className={`chip ${compare?.code === v.code ? "chip-on" : "chip-off"}`}>{v.short}</Link>
          ))}
        </div>

        <h1 className="mb-1 text-3xl font-bold text-msa-deep">{book.name} {chapter}</h1>
        <p className="mb-6 text-sm text-slate-500">{version.name}{compare ? ` · comparé avec ${compare.name}` : ""}</p>

        {!main.complete && (
          <div className="mb-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
            Mode démonstration : seuls quelques passages de la Louis Segond 1910 sont intégrés.
            {main.verses.length ? " Les versets affichés sont un extrait de ce chapitre." : " Ce chapitre n'est pas encore importé."}{" "}
            Le texte intégral s&apos;importe dans Neon avec <code className="rounded bg-white px-1">npm run bible:import</code>.
          </div>
        )}

        <VerseReader
          bookOsis={book.osis}
          bookName={book.name}
          chapter={chapter}
          version={version.short}
          verses={main.verses}
          compare={other ? { name: compare!.short, verses: other.verses } : null}
          highlight={hlStart ? [hlStart, hlEnd || hlStart] : null}
          linkedVerses={[...linked]}
          canonicalHref={`/bible/${book.slug}/${chapter}`}
        />

        <ReadingTracker osis={book.osis} slug={book.slug} bookName={book.name} chapter={chapter} chapters={book.chapters}
          version={version.code} query={qs({ v: sp.v, compare: sp.compare })} />

        <nav className="mt-8 flex justify-between" aria-label="Chapitres">
          {prev ? <Link className="btn btn-ghost" href={`/bible/${prev.book.slug}/${prev.chapter}${qs({ v: sp.v, compare: sp.compare })}`}><ChevronLeft className="h-4 w-4" /> {prev.book.name} {prev.chapter}</Link> : <span />}
          {next && <Link className="btn btn-ghost" href={`/bible/${next.book.slug}/${next.chapter}${qs({ v: sp.v, compare: sp.compare })}`}>{next.book.name} {next.chapter} <ChevronRight className="h-4 w-4" /></Link>}
        </nav>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Link href={`/comprendre/livres/${book.slug}`} className="card block p-4 hover:ring-msa-sky" style={{ boxShadow: `inset 4px 0 0 ${GROUP_COLORS[group.key]}` }}>
          <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: GROUP_COLORS[group.key] }}>Comprendre la Bible · {group.name}</span>
          <span className="mt-1 block font-semibold text-msa-deep">{sheet?.subtitle || `Comprendre ${book.name}`}</span>
          <span className="mt-1 block text-sm text-slate-600">{sheet?.content.centralIdea || (sheet ? sheet.summary : "Situer ce chapitre dans le livre et dans l'ensemble des Écritures.")}</span>
        </Link>
        <h2 className="text-lg font-bold text-msa-blue">Associé dans Sage MSA</h2>
        <details className="card p-4" open={testimonies.length > 0}>
          <summary className="flex cursor-pointer items-center gap-2 font-semibold"><Users className="h-5 w-5 text-msa-violet" /> Témoignages liés ({testimonies.length})</summary>
          <ul className="mt-3 space-y-2 text-sm">
            {testimonies.map((t) => (
              <li key={t.id}><Link className="text-msa-sky hover:underline" href={`/temoignages/${t.slug}`}>{t.title}</Link></li>
            ))}
            {!testimonies.length && <li className="text-slate-500">Aucun témoignage relié à ce chapitre.</li>}
          </ul>
        </details>
        <details className="card p-4" open={clips.length > 0}>
          <summary className="flex cursor-pointer items-center gap-2 font-semibold"><PlayCircle className="h-5 w-5 text-msa-sky" /> Extraits et prédications ({clips.length})</summary>
          <ul className="mt-3 space-y-2 text-sm">
            {clips.map((c) => (
              <li key={c.id}><Link className="text-msa-sky hover:underline" href={`/extraits/${c.slug}`}>{c.title}</Link></li>
            ))}
            {!clips.length && <li className="text-slate-500">Aucun extrait relié à ce chapitre.</li>}
          </ul>
        </details>
      </aside>
    </div>
  );
}
