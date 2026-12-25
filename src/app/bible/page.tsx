import { PageHero } from "@/components/cards";
import { BibleSearchBox } from "@/components/bible/BibleSearchBox";
import { VERSIONS } from "@/lib/bible/text";
import { ContinueReading } from "@/components/bible/ContinueReading";
import { BookGrid } from "@/components/bible/BookGrid";

export const metadata = { title: "Bible" };

export default function BiblePage() {
  return (
    <>
      <PageHero title="Bible" subtitle="Lire, rechercher, comparer et explorer les Écritures. Les références sont reliées aux témoignages et aux prédications.">
        <div className="mt-6 max-w-xl"><BibleSearchBox /></div>
      </PageHero>
      <div className="container-page py-8">
        <ContinueReading />
        <BookGrid />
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
