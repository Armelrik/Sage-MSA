import Link from "next/link";
import { Library } from "lucide-react";
import { getBooks } from "@/lib/data";
import { PageHero } from "@/components/cards";
import { BookCover } from "@/components/BookCover";

export const metadata = {
  title: "Bibliothèque Sophos",
  description: "Les livres du Pasteur Jacques Amessan : enseignements pour grandir dans la sagesse et l'adoration.",
};

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ theme?: string }> }) {
  const [{ theme }, books] = await Promise.all([searchParams, getBooks()]);
  const themes = [...new Set(books.map((b) => b.theme).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  const list = theme ? books.filter((b) => b.theme === theme) : books;
  return (
    <>
      <PageHero title="Bibliothèque Sophos" subtitle="Les livres du Pasteur Jacques Amessan : des enseignements pour grandir dans la sagesse, la prière et l'adoration." />
      <div className="container-page py-8">
        {themes.length > 1 && (
          <nav className="mb-6 flex flex-wrap gap-2" aria-label="Thèmes">
            <Link href="/bibliotheque" className={`chip ${!theme ? "chip-on" : "chip-off"}`}>Tous</Link>
            {themes.map((t) => (
              <Link key={t} href={`/bibliotheque?theme=${encodeURIComponent(t)}`} className={`chip ${theme === t ? "chip-on" : "chip-off"}`}>{t}</Link>
            ))}
          </nav>
        )}
        {list.length === 0 ? (
          <div className="card mx-auto max-w-xl p-8 text-center">
            <Library className="mx-auto h-10 w-10 text-msa-gold" />
            <p className="mt-3 font-semibold text-msa-deep">Les livres arrivent bientôt</p>
            <p className="mt-1 text-sm text-slate-600">Le catalogue de la bibliothèque Sophos est en cours de mise en ligne.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {list.map((b) => (
              <li key={b.id}>
                <Link href={`/bibliotheque/${b.slug}`} className="group block">
                  <div className="transition group-hover:-translate-y-1"><BookCover book={b} sizes="(min-width:1024px) 220px, 45vw" /></div>
                  <p className="mt-3 font-semibold leading-snug text-msa-deep group-hover:underline">{b.title}</p>
                  {b.subtitle && <p className="text-sm text-slate-500">{b.subtitle}</p>}
                  {b.featured && <span className="mt-1 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">À la une</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
