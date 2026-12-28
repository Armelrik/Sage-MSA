import Link from "next/link";
import { pageSession } from "@/lib/admin/guard";
import { getConnectionStats } from "@/lib/admin/stats";
import { hasDatabase } from "@/lib/db";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { Bars, nf, PeriodNav, pickDays, Tile } from "@/components/admin/StatsUI";
import { NAV } from "@/lib/nav";

export const metadata = { title: "Connexions — Administration", robots: { index: false } };
export const dynamic = "force-dynamic";

const DEVICES: Record<string, string> = { mobile: "Téléphone (site)", tablette: "Tablette (site)", ordinateur: "Ordinateur", application: "Application mobile" };
const VIA: Record<string, string> = { site: "Connexion sur le site", application: "Connexion dans l'application", inscription: "Création de compte" };
const fmtDay = (d: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-FR", { ...o, timeZone: "UTC" });
const fmtAt = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });

/** Nom lisible d'une page : titre de la navigation, sinon l'adresse. */
const PAGE_NAMES = new Map<string, string>([["/", "Accueil"], ["/connexion", "Connexion"], ["/mon-espace", "Mon espace"], ["/dons", "Faire un don"],
  ["/notifications", "Notifications"], ["/recherche", "Recherche"], ["/temoignages/soumettre", "Partager un témoignage"], ["/partager", "Partager un témoignage"], ...NAV.flatMap((g) => [...(g.href ? [[g.href, g.label] as [string, string]] : []), ...(g.items ?? []).map((i) => [i.href, i.label] as [string, string])])]);
function pageLabel(path: string) {
  const app = path.startsWith("/app");
  const p = app ? path.slice(4) || "/" : path;
  const parent = p.split("/").slice(0, 2).join("/");
  const name = PAGE_NAMES.get(p) ?? (PAGE_NAMES.get(parent) ? `${PAGE_NAMES.get(parent)} · ${decodeURIComponent(p.slice(parent.length + 1)).replace(/-/g, " ")}` : p);
  return app ? `Application · ${name}` : name;
}

/** Colonnes d'une seule série (une par jour, ou par semaine sur un an) ; valeur au survol et dans le tableau. */
function Daily({ title, unit, rows, tone }: { title: string; unit: string; rows: { day: string; n: number }[]; tone: string }) {
  const weekly = rows.length > 120;
  const data = weekly
    ? rows.reduce<{ day: string; n: number }[]>((acc, r, i) => { if (i % 7 === 0) acc.push({ day: r.day, n: 0 }); acc[acc.length - 1].n += r.n; return acc; }, [])
    : rows;
  const max = Math.max(1, ...data.map((d) => d.n));
  const total = data.reduce((a, d) => a + d.n, 0);
  const every = Math.ceil(data.length / 8);
  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-msa-deep">{title}</h3>
        <p className="text-xs text-slate-500">{weekly ? "par semaine" : "par jour"} · max {nf(max)} {unit}</p>
      </div>
      {total === 0 ? <p className="mt-3 text-sm text-slate-500">Aucune donnée sur la période.</p> : (
        <>
          <div className="mt-4 flex h-40 items-end gap-px border-b border-slate-200" role="img" aria-label={`${title} : ${nf(total)} ${unit} sur la période (détail dans le tableau)`}>
            {data.map((d) => (
              <div key={d.day} className="group relative flex h-full flex-1 items-end" title={`${weekly ? "Semaine du " : ""}${fmtDay(d.day, { weekday: weekly ? undefined : "short", day: "numeric", month: "short" })} : ${nf(d.n)} ${unit}`}>
                <span className={`block w-full rounded-t-sm ${tone} opacity-90 group-hover:opacity-100`} style={{ height: d.n ? `${Math.max(2, (d.n / max) * 100)}%` : 0 }} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-px text-[10px] text-slate-500">
            {data.map((d, i) => <span key={d.day} className="flex-1 truncate">{i % every === 0 ? fmtDay(d.day) : ""}</span>)}
          </div>
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-xs text-msa-sky">Voir le tableau</summary>
            <table className="mt-2 w-full max-w-xs text-left text-sm tabular-nums">
              <thead><tr className="text-slate-500"><th className="font-normal">{weekly ? "Semaine du" : "Jour"}</th><th className="text-right font-normal">{unit}</th></tr></thead>
              <tbody>{[...data].reverse().map((d) => <tr key={d.day}><td>{fmtDay(d.day, { day: "numeric", month: "short", year: "numeric" })}</td><td className="text-right">{nf(d.n)}</td></tr>)}</tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}

export default async function ConnexionsPage({ searchParams }: { searchParams: Promise<{ jours?: string }> }) {
  const session = await pageSession("dashboard.view", "/admin/connexions");
  if (!session) return <NotAllowed />;
  if (session.demo || !hasDatabase()) return <p className="container-page py-16 text-center">Les statistiques nécessitent la base Neon.</p>;
  const days = pickDays((await searchParams).jours);
  const s = await getConnectionStats(session, days);
  const v = s.visits, l = s.logins;
  // Moyenne sur les jours écoulés depuis la première visite enregistrée (le comptage a commencé en cours de période).
  const first = v.daily.findIndex((d) => d.visitors > 0);
  const avg = first < 0 ? 0 : v.visitors / (v.daily.length - first);
  const perVisit = v.visitors ? (v.pages / v.visitors).toFixed(1).replace(".", ",") : "0";
  return (
    <div className="container-page space-y-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-msa-ink">Connexions et fréquentation</h2>
          <p className="text-sm text-slate-500"><Link href={`/admin/statistiques?jours=${days}`} className="text-msa-sky hover:underline">← Statistiques des contenus</Link></p>
        </div>
        <PeriodNav base="/admin/connexions" days={days} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Visiteurs" value={nf(v.visitors)} sub={`uniques par jour, sur ${days} j`} />
        <Tile label="Aujourd'hui" value={nf(v.today)} sub="visiteurs depuis minuit" />
        <Tile label="Pages vues" value={nf(v.pages)} sub={`${perVisit} pages par visite`} />
        <Tile label="Moyenne par jour" value={avg >= 10 || avg === 0 ? nf(Math.round(avg)) : avg.toFixed(1).replace(".", ",")} sub="visiteurs" />
        <Tile label="Connexions aux comptes" value={nf(l.total)} sub={`sur ${days} j`} />
        <Tile label="Membres connectés" value={nf(l.members)} sub="comptes différents" />
        <Tile label="Comptes créés" value={nf(l.registrations)} sub={`sur ${days} j`} />
        <Tile label="Échecs de connexion" value={nf(l.failed_24h)} sub="dernières 24 h" />
      </div>

      <Daily title="Visiteurs" unit="visiteurs" tone="bg-msa-sky" rows={v.daily.map((d) => ({ day: d.day, n: d.visitors }))} />
      <Daily title="Connexions aux comptes" unit="connexions" tone="bg-msa-violet" rows={l.daily} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Bars title="Pages les plus vues" empty="Aucune visite enregistrée." rows={v.top_pages.map((r) => ({ label: pageLabel(r.name), n: r.n, href: r.name.startsWith("/app") ? undefined : r.name }))} />
        <Bars title="Appareils (visiteurs)" empty="Aucune visite enregistrée." rows={v.devices.map((r) => ({ label: DEVICES[r.name] ?? r.name, n: r.n }))} />
        <Bars title="Provenance (visiteurs)" empty="Aucune visite enregistrée." rows={v.sources.map((r) => ({ label: r.name === "direct" ? "Accès direct ou favori" : r.name, n: r.n }))} />
        <Bars title="Connexions par canal" empty="Aucune connexion sur la période." rows={l.via.map((r) => ({ label: VIA[r.name] ?? r.name, n: r.n }))} />
      </div>

      {l.recent && (
        <section className="card overflow-hidden">
          <div className="p-5 pb-3">
            <h3 className="font-semibold text-msa-deep">Dernières connexions</h3>
            <p className="text-xs text-slate-500">Visible uniquement par les gestionnaires des comptes. Heure d&apos;Abidjan (GMT).</p>
          </div>
          {l.recent.length === 0 ? <p className="px-5 pb-5 text-sm text-slate-500">Aucune connexion sur la période.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-msa-mist text-slate-500">
                  <tr><th className="px-5 py-2 font-normal">Membre</th><th className="px-3 py-2 font-normal">Dernière connexion</th><th className="px-3 py-2 font-normal">Canal</th><th className="px-5 py-2 text-right font-normal">Sur {days} j</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {l.recent.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-2"><Link href={`/admin/utilisateurs/${r.id}`} className="font-medium text-msa-deep hover:underline">{r.name}</Link><span className="block text-xs text-slate-500">{r.email}</span></td>
                      <td className="whitespace-nowrap px-3 py-2 tabular-nums">{fmtAt(r.at)}</td>
                      <td className="px-3 py-2">{r.via === "application" ? "Application" : r.via === "inscription" ? "Inscription" : "Site"}</td>
                      <td className="px-5 py-2 text-right tabular-nums">{nf(r.count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <p className="text-xs text-slate-500">
        Fréquentation anonyme : chaque navigateur ou téléphone tire au hasard un identifiant renouvelé chaque jour. On compte ainsi les visiteurs
        de la journée sans adresse IP, sans cookie et sans lien avec le compte ; un même visiteur revenu deux jours compte deux fois. Les robots
        et les pages d&apos;administration ne sont pas comptés. Données conservées 13 mois.
      </p>
    </div>
  );
}
