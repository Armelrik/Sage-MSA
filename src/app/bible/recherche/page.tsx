import Link from "next/link";
import { searchBible } from "@/lib/data";
import { bookByOsis } from "@/lib/bible/books";
import { BibleSearchBox } from "@/components/bible/BibleSearchBox";

export const metadata = { title: "Recherche biblique" };

export default async function BibleSearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const results = q ? await searchBible("lsg", q, 50) : [];
  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="section-title mb-4">Recherche dans la Bible</h1>
      <BibleSearchBox initial={q} dark={false} />
      <p className="mt-4 text-sm text-slate-500">{q ? `${results.length} résultat(s) pour « ${q} » — Louis Segond 1910` : "Saisissez un mot, une expression ou une référence."}</p>
      <ul className="mt-4 space-y-3">
        {results.map((r) => {
          const b = bookByOsis(r.book)!;
          return (
            <li key={`${r.book}.${r.chapter}.${r.verse}`} className="card p-4">
              <Link href={`/bible/${b.slug}/${r.chapter}?hl=${r.verse}#v${r.verse}`} className="font-semibold text-msa-sky">{b.name} {r.chapter}:{r.verse}</Link>
              <p className="scripture mt-1">{r.text}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
