import { pageSession } from "@/lib/admin/guard";
import { listPrayers } from "@/lib/community";
import { PRAYER_CATEGORY_LABELS } from "@/lib/labels";
import { formatDate } from "@/lib/format";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { ModerateButtons } from "./ModerateButtons";

export const metadata = { title: "Sujets de prière — Administration" };
export const dynamic = "force-dynamic";

export default async function PrayerAdmin() {
  const session = await pageSession("prayer.moderate", "/admin/priere");
  if (!session) return <NotAllowed />;
  const [flagged, recent] = await Promise.all([listPrayers(session, { scope: "moderation", limit: 50 }), listPrayers(session, { limit: 30 })]);
  return (
    <div className="container-page max-w-4xl py-8">
      <h1 className="section-title">Sujets de prière</h1>
      <p className="mt-2 text-sm text-slate-600">Les sujets sont publiés directement par les membres connectés. Un sujet signalé 3 fois est masqué automatiquement en attendant votre décision.</p>
      <h2 className="mt-8 text-lg font-semibold text-msa-deep">À examiner ({flagged.length})</h2>
      {flagged.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucun sujet signalé.</p> : (
        <ul className="mt-3 space-y-3">{flagged.map((p) => (
          <li key={p.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className={`chip ${p.status === "masque" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>{p.status === "masque" ? "Masqué" : "Publié"}</span>
              <span>{p.reportCount} signalement{p.reportCount > 1 ? "s" : ""}</span><span>·</span><span>{p.authorName}</span><span>·</span>
              <span>{PRAYER_CATEGORY_LABELS[p.category]}</span><span>·</span><span>{formatDate(p.createdAt, { day: "numeric", month: "short" })}</span>
            </div>
            <p className="mt-2 whitespace-pre-line text-slate-800">{p.body}</p>
            <ModerateButtons id={p.id} hidden={p.status === "masque"} />
          </li>))}</ul>
      )}
      <h2 className="mt-10 text-lg font-semibold text-msa-deep">Derniers sujets publiés</h2>
      <ul className="mt-3 divide-y divide-slate-100 rounded-2xl bg-white shadow-card">{recent.map((p) => (
        <li key={p.id} className="flex items-start justify-between gap-4 p-4">
          <div className="min-w-0"><p className="text-xs text-slate-500">{p.authorName} · {PRAYER_CATEGORY_LABELS[p.category]} · {p.prayerCount} prière{p.prayerCount > 1 ? "s" : ""}</p>
            <p className="mt-1 line-clamp-2 text-sm">{p.body}</p></div>
          <ModerateButtons id={p.id} hidden={false} compact />
        </li>))}</ul>
    </div>
  );
}
