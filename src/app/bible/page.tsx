import Link from "next/link";
import { BOOKS } from "@/lib/bible/books";
import { PageHero } from "@/components/cards";
import { BibleSearchBox } from "@/components/bible/BibleSearchBox";
import { VERSIONS } from "@/lib/bible/text";
import { ContinueReading } from "@/components/bible/ContinueReading";

export const metadata = { title: "Bible" };

export default function BiblePage() {
  return (
    <>
      <PageHero title="Bible" subtitle="Lire, rechercher, comparer et explorer les Écritures. Les références sont reliées aux témoignages et aux prédications.">
        <div className="mt-6 max-w-xl"><BibleSearchBox /></div>
      </PageHero>
      <div className="container-page py-8">
        <ContinueReading />
        {(["AT", "NT"] as const).map((t) => (
          <section key={t} className="mb-10">
            <h2 className="section-title mb-4">{t === "AT" ? "Ancien Testament" : "Nouveau Testament"}</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {BOOKS.filter((b) => b.testament === t).map((b) => (
                <Link key={b.osis} href={`/bible/${b.slug}/1`} className="card px-3 py-2.5 text-sm font-medium hover:ring-msa-sky">
                  {b.name} <span className="text-xs text-slate-400">· {b.chapters}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
        <section className="card p-5 text-sm">
          <h2 className="mb-2 font-semibold text-msa-deep">Traductions</h2>
          <ul className="space-y-1">
            {VERSIONS.map((v) => (
              <li key={v.code}><span className="font-medium">{v.name}</span> — <span className={v.licensed ? "text-emerald-700" : "text-amber-700"}>{v.license}</span></li>
            ))}
          </ul>
          <p className="mt-3 text-slate-500">Les traductions protégées ne sont affichées qu&apos;après obtention des licences de reproduction et de diffusion.</p>
        </section>
      </div>
    </>
  );
}
