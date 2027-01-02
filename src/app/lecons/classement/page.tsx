import Link from "next/link";
import { Church, Trophy } from "lucide-react";
import { getSession } from "@/lib/auth";
import { churchLeaderboard, leaderboard, PERIODS, type Period } from "@/lib/lessons";
import { Leaderboard } from "@/components/lessons/Leaderboard";

export const metadata = { title: "Classement — Leçons du culte" };
export const dynamic = "force-dynamic";

export default async function RankingPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const { periode } = await searchParams;
  const period = (periode && periode in PERIODS ? periode : "semaine") as Period;
  const session = await getSession();
  if (!session || session.demo) {
    return (
      <div className="container-page max-w-xl py-16 text-center">
        <Trophy className="mx-auto h-10 w-10 text-msa-gold" />
        <p className="mt-3 text-slate-700">Le classement des Leçons du culte est réservé aux membres connectés.</p>
        <Link href="/connexion?next=/lecons/classement" className="btn btn-primary mt-4">Se connecter</Link>
      </div>
    );
  }
  const [rows, churches] = await Promise.all([leaderboard(session, period, 50), churchLeaderboard(session, period)]);
  const max = Math.max(1, ...churches.map((c) => c.points));
  return (
    <div className="container-page py-8">
      <p className="text-sm"><Link href="/lecons" className="text-msa-sky hover:underline">← Leçons du culte</Link></p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title flex items-center gap-2"><Trophy className="h-6 w-6 text-msa-gold" /> Classement</h1>
        <nav aria-label="Période" className="flex gap-1 rounded-full bg-white p-1 text-sm ring-1 ring-slate-200">
          {(Object.entries(PERIODS) as [Period, string][]).map(([k, l]) => (
            <Link key={k} href={`/lecons/classement?periode=${k}`} aria-current={k === period ? "page" : undefined}
              className={`rounded-full px-3 py-1 ${k === period ? "bg-msa-blue text-white" : "text-slate-600 hover:bg-msa-mist"}`}>{l}</Link>
          ))}
        </nav>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <Leaderboard rows={rows} title={`Membres · ${PERIODS[period].toLowerCase()}`} />
        <section className="card p-5 lg:self-start">
          <h2 className="flex items-center gap-2 font-semibold text-msa-deep"><Church className="h-5 w-5 text-msa-violet" /> Églises</h2>
          {churches.length === 0 ? <p className="mt-3 text-sm text-slate-500">Aucun point sur la période.</p> : (
            <ul className="mt-3 space-y-2.5">
              {churches.map((c) => (
                <li key={c.church} className="text-sm">
                  <div className="flex justify-between gap-2"><span className="truncate text-slate-700">{c.church}</span><span className="font-semibold tabular-nums text-msa-blue">{c.points.toLocaleString("fr-FR")} pts</span></div>
                  <span className="mt-1 block h-2 rounded-full bg-slate-100"><span className="block h-2 rounded-full bg-msa-violet" style={{ width: `${Math.max(3, (c.points / max) * 100)}%` }} /></span>
                  <span className="text-xs text-slate-500">{c.members} membre{c.members > 1 ? "s" : ""} participant{c.members > 1 ? "s" : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <p className="mt-6 text-xs text-slate-500">Les membres qui ont choisi de ne pas apparaître ne sont pas listés ; leurs points comptent quand même pour leur église. Le classement repart de zéro chaque lundi et chaque premier du mois.</p>
    </div>
  );
}
