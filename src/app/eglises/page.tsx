import Link from "next/link";
import { MapPin } from "lucide-react";
import { PageHero } from "@/components/cards";
import { getChurches } from "@/lib/data";

export const metadata = { title: "Nos églises" };

export default async function ChurchesPage() {
  const churches = await getChurches();
  return (
    <>
      <PageHero title="Le réseau MSA" subtitle="Une seule plateforme pour toutes les assemblées de la Maison de Sagesse et d'Adoration." />
      <div className="container-page grid gap-5 py-8 sm:grid-cols-2 lg:grid-cols-3">
        {churches.map((c) => (
          <Link key={c.id} href={`/eglises/${c.slug}`} className="card p-6 hover:ring-msa-sky">
            {c.isMain && <span className="chip mb-2 bg-msa-gold/20 text-xs text-[#7a5a10]">Église principale</span>}
            <p className="text-xl font-bold text-msa-deep">{c.name}</p>
            <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-4 w-4" /> {c.city}, {c.country}</p>
            <p className="mt-3 text-sm text-slate-600">{c.description}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
