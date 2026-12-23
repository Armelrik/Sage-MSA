import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BookOpen, ExternalLink, ShoppingBag } from "lucide-react";
import { getBook, getBooks } from "@/lib/data";
import { BookCover } from "@/components/BookCover";
import { ShareButton } from "@/components/ShareButton";
import { formatDate } from "@/lib/format";
import { BOOK_FORMAT_LABELS } from "@/lib/labels";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getBook((await params).slug);
  return b ? { title: `${b.title} — Bibliothèque Sophos`, description: b.description.slice(0, 160), openGraph: { title: b.title, images: b.cover ? [b.cover] : undefined } } : {};
}

export default async function BookPage({ params }: Props) {
  const b = await getBook((await params).slug);
  if (!b) notFound();
  const others = (await getBooks()).filter((x) => x.id !== b.id).slice(0, 5);
  const details = [
    b.publishedOn && ["Parution", formatDate(b.publishedOn, { month: "long", year: "numeric" })],
    b.pages && ["Pages", String(b.pages)],
    b.formats.length > 0 && ["Formats", b.formats.map((f) => BOOK_FORMAT_LABELS[f]).join(", ")],
    b.isbn && ["ISBN", b.isbn],
    b.price && ["Prix", b.price],
  ].filter(Boolean) as [string, string][];
  return (
    <article className="container-page py-8">
      <nav className="mb-6 text-sm text-slate-500"><Link href="/bibliotheque" className="hover:underline">Bibliothèque Sophos</Link>{b.theme ? ` / ${b.theme}` : ""}</nav>
      <div className="grid gap-8 md:grid-cols-[280px_1fr]">
        <div className="mx-auto w-56 md:w-full"><BookCover book={b} sizes="280px" priority /></div>
        <div>
          <h1 className="text-3xl font-bold text-msa-deep sm:text-4xl">{b.title}</h1>
          {b.subtitle && <p className="mt-2 text-lg text-slate-600">{b.subtitle}</p>}
          <p className="mt-2 font-medium text-msa-violet">{b.author}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {b.readUrl && <a href={b.readUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary"><BookOpen className="h-4 w-4" /> Lire</a>}
            {b.buyUrl && <a href={b.buyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-gold"><ShoppingBag className="h-4 w-4" /> Se procurer le livre <ExternalLink className="h-3.5 w-3.5" /></a>}
            <div className="w-full sm:w-auto"><ShareButton title={b.title} text={b.subtitle || undefined} entity="book" entityKey={b.slug} /></div>
          </div>
          {b.description && <div className="prose mt-6 max-w-none whitespace-pre-line text-slate-700">{b.description}</div>}
          {b.excerpt && (
            <figure className="mt-6 border-l-4 border-msa-gold bg-white/60 p-4">
              <figcaption className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Extrait</figcaption>
              <blockquote className="whitespace-pre-line font-serif text-lg leading-relaxed text-msa-ink">{b.excerpt}</blockquote>
            </figure>
          )}
          {details.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
              {details.map(([k, v]) => <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-medium text-msa-ink">{v}</dd></div>)}
            </dl>
          )}
        </div>
      </div>
      {others.length > 0 && (
        <section className="mt-12">
          <h2 className="section-title mb-4">Dans la même bibliothèque</h2>
          <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {others.map((o) => (
              <li key={o.id}><Link href={`/bibliotheque/${o.slug}`} className="group block"><BookCover book={o} /><p className="mt-2 text-sm font-semibold text-msa-deep group-hover:underline">{o.title}</p></Link></li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
