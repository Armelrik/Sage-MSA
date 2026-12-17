import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/cards";
import { getEvents, getChurches } from "@/lib/data";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Programmes" };

const TYPE_LABELS: Record<string, string> = { culte: "Culte", veillee: "Veillée", convention: "Convention", conference: "Conférence", seminaire: "Séminaire", retraite: "Retraite", service_prophetique: "Service prophétique", invitation_exterieure: "Invitation extérieure", autre: "Autre" };

export default async function ProgramsPage() {
  const [events, churches] = await Promise.all([getEvents(), getChurches()]);
  const now = new Date();
  const upcoming = events.filter((e) => new Date(e.endsAt ?? e.startsAt) >= now).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = events.filter((e) => new Date(e.endsAt ?? e.startsAt) < now);
  const Grid = ({ list }: { list: typeof events }) => (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((e) => (
        <Link key={e.id} href={`/programmes/${e.slug}`} className="card group overflow-hidden">
          <div className="relative aspect-video bg-gradient-to-br from-msa-blue to-msa-violet">
            {e.poster ? <Image src={e.poster} alt="" fill className="object-cover transition group-hover:scale-105" sizes="(min-width:1024px) 33vw, 100vw" />
              : <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-lg font-bold text-white">{e.name}</p>}
          </div>
          <div className="p-4">
            <p className="text-xs font-semibold uppercase text-msa-violet">{TYPE_LABELS[e.type]}{e.series ? ` · ${e.series}` : ""}</p>
            <p className="mt-1 font-semibold text-msa-deep">{e.name}</p>
            <p className="mt-1 text-sm text-slate-500">{formatDate(e.startsAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {churches.find((c) => c.id === e.churchId)?.name ?? e.externalOrganizer ?? e.city}</p>
          </div>
        </Link>
      ))}
    </div>
  );
  return (
    <>
      <PageHero title="Programmes" subtitle="Cultes, veillées, Soirées de Vérités Profondes, conventions et invitations extérieures." />
      <div className="container-page space-y-10 py-8">
        <section><h2 className="section-title mb-4">À venir</h2>{upcoming.length ? <Grid list={upcoming} /> : <p className="text-slate-500">Aucun programme annoncé.</p>}</section>
        <section><h2 className="section-title mb-4">Programmes passés</h2><Grid list={past} /></section>
      </div>
    </>
  );
}
