import Link from "next/link";
import { Search } from "lucide-react";
import { globalSearch } from "@/lib/data";
import { bookByOsis } from "@/lib/bible/books";
import { parseRef, refHref, formatRef } from "@/lib/bible/refs";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Recherche" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const ref = q ? parseRef(q) : null;
  const r = q ? await globalSearch(q) : null;
  const total = r ? Object.values(r).reduce((n, l) => n + l.length, 0) : 0;
  const Group = ({ title, children, count }: { title: string; children: React.ReactNode; count: number }) =>
    count ? <section className="mt-8"><h2 className="mb-3 font-semibold text-msa-deep">{title} <span className="text-slate-400">({count})</span></h2><ul className="card divide-y divide-slate-100">{children}</ul></section> : null;
  const Row = ({ href, title, meta }: { href: string; title: string; meta?: string }) => <li><Link href={href} className="block p-3 hover:bg-msa-mist"><span className="font-medium text-msa-deep">{title}</span>{meta && <span className="block text-xs text-slate-500">{meta}</span>}</Link></li>;
  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="section-title">Recherche</h1>
      <form className="mt-4 flex items-center gap-2 rounded-full bg-white px-4 py-2 ring-1 ring-slate-200" role="search">
        <Search className="h-5 w-5 text-slate-400" />
        <input name="q" defaultValue={q} autoFocus placeholder="Témoignages, prédications, programmes, Marc 5:34…" className="w-full bg-transparent py-1 outline-none" />
      </form>
      <p className="mt-2 text-xs text-slate-500">Exemples : <Link className="underline" href="/recherche?q=guérison">guérison</Link> · <Link className="underline" href="/recherche?q=Marc 5:34">Marc 5:34</Link> · <Link className="underline" href="/recherche?q=Paris">Paris</Link> · <Link className="underline" href="/recherche?q=onction">onction</Link></p>
      {ref && <Link href={refHref(ref)} className="card mt-6 block p-4 font-semibold text-msa-sky">Ouvrir {formatRef(ref)} dans la Bible →</Link>}
      {r && (
        <>
          <p className="mt-6 text-sm text-slate-500">{total} résultat(s) pour « {q} »</p>
          <Group title="Témoignages" count={r.testimonies.length}>{r.testimonies.map((t) => <Row key={t.id} href={`/temoignages/${t.slug}`} title={t.title} meta={t.verses.map(formatRef).join(", ")} />)}</Group>
          <Group title="Extraits et prédications" count={r.clips.length}>{r.clips.map((c) => <Row key={c.id} href={`/extraits/${c.slug}`} title={c.title} meta={formatDate(c.date)} />)}</Group>
          <Group title="Programmes" count={r.events.length}>{r.events.map((e) => <Row key={e.id} href={`/programmes/${e.slug}`} title={e.name} meta={formatDate(e.startsAt)} />)}</Group>
          <Group title="Actualités" count={r.news.length}>{r.news.map((n) => <Row key={n.id} href={`/news/${n.slug}`} title={n.title} meta={formatDate(n.publishedAt)} />)}</Group>
          <Group title="Intervenants" count={r.speakers.length}>{r.speakers.map((s) => <Row key={s.id} href={`/intervenants/${s.slug}`} title={s.name} meta={s.ministry} />)}</Group>
          <Group title="Églises" count={r.churches.length}>{r.churches.map((c) => <Row key={c.id} href={`/eglises/${c.slug}`} title={c.name} meta={`${c.city}, ${c.country}`} />)}</Group>
          <Group title="Versets (LSG)" count={r.verses.length}>{r.verses.map((v) => { const b = bookByOsis(v.book)!; return <Row key={`${v.book}${v.chapter}${v.verse}`} href={`/bible/${b.slug}/${v.chapter}?hl=${v.verse}#v${v.verse}`} title={`${b.name} ${v.chapter}:${v.verse}`} meta={v.text} />; })}</Group>
        </>
      )}
    </div>
  );
}
