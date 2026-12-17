import { BookMarked, ExternalLink } from "lucide-react";
import { getMagazine } from "@/lib/data";
import { PageHero } from "@/components/cards";
import { formatDate } from "@/lib/format";

export const metadata = { title: "BDM Magazine", description: "Le journal du ministère MSA." };

export default async function BdmPage() {
  const issues = await getMagazine();
  const [latest, ...older] = issues;
  return (
    <>
      <PageHero title="BDM Magazine" subtitle="Le journal du ministère. La plateforme BDM Magazine reste indépendante : Sage MSA référence ses dernières publications." />
      <div className="container-page grid gap-8 py-8 lg:grid-cols-[360px_1fr]">
        {latest && (
          <div className="card overflow-hidden">
            <div className="flex aspect-[3/4] flex-col justify-between bg-gradient-to-br from-[#7a1426] via-[#4b0f2b] to-msa-deep p-8 text-white">
              <p className="font-serif text-5xl font-bold">BDM</p>
              <div><p className="text-sm uppercase tracking-widest text-msa-gold">Magazine</p><p className="mt-2 text-2xl font-semibold">{latest.issue}</p></div>
            </div>
            <div className="p-5">
              <p className="text-sm text-slate-500">{formatDate(latest.date, { day: "numeric", month: "long", year: "numeric" })}</p>
              <p className="mt-2">{latest.description}</p>
              <a href={latest.url} target="_blank" rel="noopener noreferrer" className="btn btn-gold mt-4 w-full">Lire le magazine <ExternalLink className="h-4 w-4" /></a>
            </div>
          </div>
        )}
        <div>
          <h2 className="section-title mb-4">Éditions précédentes</h2>
          <ul className="space-y-3">
            {older.map((i) => (
              <li key={i.id} className="card flex items-center gap-4 p-4">
                <BookMarked className="h-8 w-8 text-msa-gold" />
                <div className="flex-1"><p className="font-semibold">{i.issue}</p><p className="text-sm text-slate-500">{i.description}</p></div>
                <a href={i.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Lire</a>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-slate-500">Les publications sont synchronisées par flux RSS / API lorsque disponible, ou saisies manuellement par l&apos;équipe éditoriale (titre, couverture, date, description, lien).</p>
        </div>
      </div>
    </>
  );
}
