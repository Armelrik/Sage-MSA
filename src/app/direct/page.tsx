import Link from "next/link";
import { CalendarDays, ExternalLink, Radio } from "lucide-react";
import { currentLive, pastLives } from "@/lib/live";
import { getUpcomingEvents } from "@/lib/data";
import { formatDate, formatTime } from "@/lib/format";

export const metadata = { title: "Culte en direct", description: "Suivez les cultes de la Maison de Sagesse et d'Adoration en direct." };
export const dynamic = "force-dynamic";

const fmt = (d: string) => new Date(d).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });

export default async function LivePage() {
  const [live, past, upcoming] = await Promise.all([currentLive(), pastLives(6), getUpcomingEvents().catch(() => [])]);
  const next = upcoming.filter((e) => e.type === "culte").slice(0, 3);
  return (
    <>
      <section className="bg-msa-deep py-8 text-white">
        <div className="container-page">
          {live ? (
            <>
              <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-red-400">
                <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" /></span>
                En direct depuis {formatTime(live.startedAt)}
              </p>
              <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{live.title}</h1>
              {live.event && <p className="mt-1 text-white/80"><Link href={`/programmes/${live.event.slug}`} className="hover:underline">{live.event.name}</Link>{live.church ? ` · ${live.church}` : ""}</p>}
              <div className="mt-5 overflow-hidden rounded-2xl bg-black shadow-2xl">
                {live.embedUrl ? (
                  <iframe src={live.embedUrl} title={live.title} className="aspect-video w-full" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
                ) : (
                  <div className="flex aspect-video flex-col items-center justify-center gap-4 p-6 text-center">
                    <Radio className="h-10 w-10 text-red-400" />
                    <p className="max-w-md text-white/85">Ce direct se regarde sur la plateforme de diffusion.</p>
                    <a href={live.url} target="_blank" rel="noopener noreferrer" className="btn btn-gold">Ouvrir le direct <ExternalLink className="h-4 w-4" /></a>
                  </div>
                )}
              </div>
              <p className="mt-3 text-sm text-white/70">
                La vidéo ne s&apos;affiche pas ? <a href={live.url} target="_blank" rel="noopener noreferrer" className="underline">Ouvrir sur {live.platform === "youtube" ? "YouTube" : live.platform === "facebook" ? "Facebook" : "la plateforme"}</a>.
              </p>
            </>
          ) : (
            <>
              <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-msa-gold"><Radio className="h-4 w-4" /> Culte en direct</p>
              <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Pas de direct en ce moment</h1>
              <p className="mt-2 max-w-2xl text-white/80">Dès que le culte commence, un bandeau rouge « En direct » apparaît en haut du site et les membres reçoivent une notification. En attendant, écoutez la <Link href="/radio" className="text-msa-gold underline">Radio MSA</Link>.</p>
            </>
          )}
        </div>
      </section>

      <div className="container-page grid gap-8 py-8 lg:grid-cols-2">
        <section>
          <h2 className="section-title flex items-center gap-2"><CalendarDays className="h-5 w-5 text-msa-gold" /> Prochains cultes</h2>
          {next.length === 0 ? <p className="mt-3 text-sm text-slate-500">Les prochains cultes seront annoncés dans les <Link href="/programmes" className="text-msa-sky underline">programmes</Link>.</p> : (
            <ul className="mt-3 space-y-2">{next.map((e) => (
              <li key={e.id}><Link href={`/programmes/${e.slug}`} className="card block p-4 hover:shadow-lg">
                <p className="font-semibold text-msa-deep">{e.name}</p>
                <p className="text-sm text-slate-600">{formatDate(e.startsAt, { weekday: "long", day: "numeric", month: "long" })} · {formatTime(e.startsAt)} · {e.venue || e.city}</p>
              </Link></li>))}</ul>
          )}
        </section>
        <section>
          <h2 className="section-title">Directs précédents</h2>
          {past.length === 0 ? <p className="mt-3 text-sm text-slate-500">Aucun direct pour l&apos;instant.</p> : (
            <ul className="mt-3 space-y-2">{past.map((l) => (
              <li key={l.id}><a href={l.url} target="_blank" rel="noopener noreferrer" className="card flex items-center gap-3 p-4 hover:shadow-lg">
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-msa-deep">{l.title}</span><span className="block text-sm text-slate-600">{fmt(l.startedAt)}</span></span>
                <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
              </a></li>))}</ul>
          )}
        </section>
      </div>
    </>
  );
}
