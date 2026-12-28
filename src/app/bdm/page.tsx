import { BookMarked, ExternalLink } from "lucide-react";
import { getMagazine } from "@/lib/data";
import { PageHero } from "@/components/cards";
import { formatDate } from "@/lib/format";
import { BTB_URL } from "@/lib/nav";

export const metadata = { title: "BTB Mag", description: "BTB Mag, le magazine du Collectif des Frères en Christ." };

export default async function BtbPage() {
  const issues = await getMagazine();
  const host = BTB_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <>
      <PageHero title="BTB Mag" subtitle="Le magazine du Collectif des Frères en Christ. Sage MSA vous y conduit ; le magazine reste publié sur son propre site." />
      <div className="container-page grid gap-8 py-8 lg:grid-cols-[360px_1fr]">
        <div className="card overflow-hidden">
          <div className="flex aspect-[3/4] flex-col justify-between bg-gradient-to-br from-[#7a1426] via-[#4b0f2b] to-msa-deep p-8 text-white">
            <p className="font-serif text-5xl font-bold">BTB</p>
            <div>
              <p className="text-sm uppercase tracking-widest text-msa-gold">Mag</p>
              <p className="mt-2 text-xl font-semibold">Collectif des Frères en Christ</p>
            </div>
          </div>
          <div className="p-5">
            <a href={BTB_URL} target="_blank" rel="noopener noreferrer" className="btn btn-gold w-full">Lire BTB Mag <ExternalLink className="h-4 w-4" /></a>
            <p className="mt-2 text-center text-xs text-slate-500">Vous quittez Sage MSA pour {host}</p>
          </div>
        </div>
        <div>
          <h2 className="section-title mb-4">Éditions</h2>
          {issues.length === 0 ? (
            <p className="card p-6 text-slate-600">
              Les éditions de BTB Mag sont publiées sur <a href={BTB_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-msa-sky hover:underline">{host}</a>.
              L&apos;équipe éditoriale pourra aussi les référencer ici.
            </p>
          ) : (
            <ul className="space-y-3">
              {issues.map((i) => (
                <li key={i.id} className="card flex items-center gap-4 p-4">
                  <BookMarked className="h-8 w-8 shrink-0 text-msa-gold" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{i.issue}</p>
                    <p className="text-sm text-slate-500">{formatDate(i.date, { day: "numeric", month: "long", year: "numeric" })}{i.description ? ` · ${i.description}` : ""}</p>
                  </div>
                  <a href={i.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Lire</a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
