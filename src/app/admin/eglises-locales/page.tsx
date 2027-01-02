import Link from "next/link";
import { pageSession } from "@/lib/admin/guard";
import { reviewQueue } from "@/lib/church-space";
import { EVENT_TYPE_LABELS } from "@/lib/labels";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { SubmissionStatus } from "@/components/admin/SubmissionStatus";
import { ReviewForm } from "./ReviewForm";

export const metadata = { title: "Églises locales — Administration" };
export const dynamic = "force-dynamic";

const fmt = (d: string) => new Date(d).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });
const short = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

export default async function ChurchReview() {
  const session = await pageSession("church.review", "/admin/eglises-locales");
  if (!session) return <NotAllowed />;
  const { pending, recent } = await reviewQueue(session);
  return (
    <div className="container-page max-w-4xl space-y-8 py-8">
      <div>
        <h2 className="font-display text-xl font-bold text-msa-ink">Propositions des églises locales</h2>
        <p className="text-sm text-slate-500">Les responsables d&apos;église proposent des programmes et des annonces. « Publier » crée le programme (annoncé) ou la news (publiée) et notifie les membres ; vous pouvez ensuite les compléter (affiche, image) dans Programmes ou News. Les responsables se désignent dans Comptes.</p>
      </div>
      <section>
        <h3 className="text-lg font-semibold text-msa-deep">À examiner ({pending.length})</h3>
        {pending.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucune proposition en attente.</p> : (
          <ul className="mt-3 space-y-4">{pending.map((s) => (
            <li key={s.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className={`chip ${s.kind === "programme" ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-800"}`}>{s.kind === "programme" ? "Programme" : "Annonce"}</span>
                <span className="font-semibold text-msa-deep">{s.church}</span><span>·</span><span>par {s.submittedBy ?? "—"}</span><span>·</span><span>{short(s.createdAt)}</span>
              </div>
              <p className="mt-2 text-lg font-semibold text-msa-deep">{s.title}</p>
              {s.kind === "programme" ? (
                <p className="text-sm text-slate-600">{EVENT_TYPE_LABELS[s.eventType ?? ""]} · {s.startsAt && fmt(s.startsAt)}{s.endsAt ? ` → ${new Date(s.endsAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" })}` : ""}{s.venue ? ` · ${s.venue}` : ""}{s.city ? ` · ${s.city}` : ""}</p>
              ) : s.subtitle ? <p className="text-sm text-slate-600">{s.subtitle}</p> : null}
              {s.body && <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-800">{s.body}</p>}
              <ReviewForm id={s.id} />
            </li>))}</ul>
        )}
      </section>
      <section>
        <h3 className="text-lg font-semibold text-msa-deep">Décisions récentes</h3>
        {recent.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucune décision pour l&apos;instant.</p> : (
          <ul className="mt-3 divide-y divide-slate-100 rounded-2xl bg-white shadow-card">{recent.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
              <SubmissionStatus s={s.status} />
              <span className="min-w-0 flex-1"><span className="font-semibold text-msa-deep">{s.title}</span> <span className="text-slate-500">· {s.church}</span>
                {s.reviewNote && <span className="block text-xs text-slate-500">{s.reviewNote}</span>}</span>
              {s.eventSlug && <Link href={`/admin/programmes`} className="text-msa-sky">Programmes →</Link>}
              {s.newsSlug && <Link href={`/news/${s.newsSlug}`} className="text-msa-sky">Voir →</Link>}
            </li>))}</ul>
        )}
      </section>
    </div>
  );
}
