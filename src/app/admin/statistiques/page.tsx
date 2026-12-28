import Link from "next/link";
import { pageSession } from "@/lib/admin/guard";
import { getStats } from "@/lib/admin/stats";
import { hasDatabase } from "@/lib/db";
import { STATUS_LABELS } from "@/lib/permissions";
import type { TestimonyStatus } from "@/lib/types";
import { NotAllowed } from "@/components/admin/NotAllowed";

export const metadata = { title: "Statistiques — Administration", robots: { index: false } };

const PERIODS = [7, 30, 90, 365];
const ENTITY_LABELS: Record<string, string> = { testimony: "Témoignage", clip: "Vidéo", news: "News", event: "Programme", church: "Église", speaker: "Intervenant" };
const nf = (n: number | null | undefined) => (n ?? 0).toLocaleString("fr-FR");
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-msa-ink">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

/** Barres horizontales à une seule série : la valeur est écrite à côté de chaque barre. */
function Bars({ title, rows, empty }: { title: string; rows: { label: string; n: number; href?: string }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section className="card p-5">
      <h3 className="font-semibold text-msa-deep">{title}</h3>
      {rows.length === 0 ? <p className="mt-3 text-sm text-slate-500">{empty}</p> : (
        <ul className="mt-3 space-y-2.5">
          {rows.map((r) => (
            <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 text-sm" title={`${r.label} : ${nf(r.n)}`}>
              <span className="truncate text-slate-700">{r.href ? <Link href={r.href} className="hover:underline">{r.label}</Link> : r.label}</span>
              <span className="tabular-nums text-slate-700">{nf(r.n)}</span>
              <span className="col-span-2 mt-1 block h-2 rounded-full bg-slate-100">
                <span className="block h-2 rounded-full bg-msa-sky" style={{ width: `${Math.max(2, (r.n / max) * 100)}%` }} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Témoignages soumis et publiés par mois : barres groupées, légende et valeurs visibles. */
function Monthly({ data }: { data: { month: string; submitted: number; published: number }[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.submitted, d.published]));
  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-msa-deep">Témoignages sur 6 mois</h3>
        <div className="flex gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-msa-sky" /> Soumis</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-msa-gold" /> Publiés</span>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-6 gap-2" role="img" aria-label="Témoignages soumis et publiés par mois (détail dans le tableau ci-dessous)">
        {data.map((d) => (
          <div key={d.month} className="flex flex-col items-center">
            <div className="flex h-36 w-full items-end justify-center gap-0.5">
              {([["submitted", "bg-msa-sky", "soumis"], ["published", "bg-msa-gold", "publiés"]] as const).map(([k, cls, lbl]) => (
                <div key={k} className="flex h-full w-1/3 max-w-6 flex-col justify-end" title={`${d[k]} ${lbl}`}>
                  <span className="mb-0.5 text-center text-[10px] tabular-nums text-slate-600">{d[k] || ""}</span>
                  <span className={`block rounded-t ${cls}`} style={{ height: `${d[k] ? Math.max(3, (d[k] / max) * 100) : 0}%` }} />
                </div>
              ))}
            </div>
            <span className="mt-1 border-t border-slate-200 pt-1 text-xs text-slate-500">{MONTHS[Number(d.month.slice(5)) - 1]}</span>
          </div>
        ))}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs text-msa-sky">Voir le tableau</summary>
        <table className="mt-2 w-full text-left text-sm tabular-nums">
          <thead><tr className="text-slate-500"><th className="font-normal">Mois</th><th className="font-normal">Soumis</th><th className="font-normal">Publiés</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.month}><td>{d.month}</td><td>{d.submitted}</td><td>{d.published}</td></tr>)}</tbody>
        </table>
      </details>
    </section>
  );
}

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ jours?: string }> }) {
  const session = await pageSession("dashboard.view", "/admin/statistiques");
  if (!session) return <NotAllowed />;
  if (session.demo || !hasDatabase()) return <p className="container-page py-16 text-center">Les statistiques nécessitent la base Neon.</p>;
  const { jours } = await searchParams;
  const days = PERIODS.includes(Number(jours)) ? Number(jours) : 30;
  const s = await getStats(session, days);
  const t = s.testimonies;
  const pending = ["soumis", "en_verification", "en_attente_decision", "complement_demande"].reduce((a, k) => a + (t.by_status[k] ?? 0), 0);
  const deliveries = s.notifications.sent + s.notifications.failed;
  return (
    <div className="container-page space-y-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-msa-ink">Statistiques</h2>
        <nav aria-label="Période" className="flex gap-1 rounded-full bg-white p-1 text-sm ring-1 ring-slate-200">
          {PERIODS.map((p) => (
            <Link key={p} href={`/admin/statistiques?jours=${p}`} aria-current={p === days ? "page" : undefined}
              className={`rounded-full px-3 py-1 ${p === days ? "bg-msa-blue text-white" : "text-slate-600 hover:bg-msa-mist"}`}>{p === 365 ? "1 an" : `${p} j`}</Link>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Témoignages soumis" value={nf(t.submitted)} sub={`sur ${days} jours`} />
        <Tile label="Témoignages publiés" value={nf(t.published)} sub={t.avg_days_to_publish != null ? `${String(t.avg_days_to_publish).replace(".", ",")} j en moyenne` : `sur ${days} jours`} />
        <Tile label="En attente du comité" value={nf(pending)} sub="tous statuts en cours" />
        <Tile label="Consultations" value={nf(s.audience.views)} sub={`${nf(s.audience.shares)} partages`} />
        <Tile label="Membres" value={nf(s.community.members)} sub={`+${nf(s.community.new_members)} sur la période`} />
        <Tile label="Membres actifs" value={nf(s.community.active_members)} sub="lecture synchronisée" />
        <Tile label="Abonnés" value={nf(s.community.push_devices)} sub={`appareils push · ${nf(s.community.email_subscribers)} par e-mail`} />
        <Tile label="Notifications" value={nf(s.notifications.created)}
          sub={deliveries ? `${Math.round((s.notifications.sent / deliveries) * 100)} % d'envois réussis` : "aucun envoi"} />
      </div>

      <Monthly data={t.monthly} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Bars title={`Contenus les plus consultés (${days} j)`} empty="Aucune consultation enregistrée sur la période."
          rows={s.audience.top.map((x) => ({ label: `${ENTITY_LABELS[x.entity] ?? x.entity} · ${x.title ?? x.key}`, n: x.n, href: x.href }))} />
        <Bars title="Témoignages par statut" empty="Aucun témoignage."
          rows={Object.entries(t.by_status).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ label: STATUS_LABELS[k as TestimonyStatus] ?? k, n }))} />
        <Bars title="Témoignages publiés par église" empty="Aucun témoignage publié." rows={t.by_church.map((x) => ({ label: x.name, n: x.n }))} />
        <Bars title="Témoignages publiés par catégorie" empty="Aucun témoignage publié." rows={t.by_category.map((x) => ({ label: x.name, n: x.n }))} />
      </div>

      <section className="card p-5">
        <h3 className="font-semibold text-msa-deep">Contenus</h3>
        <dl className="mt-3 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
          {[["Vidéos publiées", s.content.clips], ["Liens vidéo à renseigner", s.content.clips_unlinked], ["News publiées", s.content.news],
            ["Programmes à venir", s.content.events_upcoming], ["Éditions BTB Mag", s.content.magazine]].map(([l, v]) => (
            <div key={l as string}><dt className="text-slate-500">{l}</dt><dd className="text-lg font-semibold tabular-nums">{nf(v as number)}</dd></div>
          ))}
          <div><dt className="text-slate-500">Fichiers stockés</dt><dd className="text-lg font-semibold tabular-nums">{String(s.content.storage_mb).replace(".", ",")} Mo</dd></div>
        </dl>
        <p className="mt-3 text-xs text-slate-500">Les consultations sont comptées de façon anonyme (une par onglet et par contenu, sans adresse IP ni compte).</p>
      </section>
    </div>
  );
}
