import Link from "next/link";
import { CalendarPlus, Megaphone } from "lucide-react";
import { pageSession } from "@/lib/admin/guard";
import { churchSubmissions, managedChurches } from "@/lib/church-space";
import { EVENT_TYPE_LABELS } from "@/lib/labels";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { SubmissionStatus } from "@/components/admin/SubmissionStatus";

export const metadata = { title: "Mon église — Administration" };
export const dynamic = "force-dynamic";

const fmt = (d: string) => new Date(d).toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });

export default async function MyChurch({ searchParams }: { searchParams: Promise<{ envoye?: string }> }) {
  const session = await pageSession("church.submit", "/admin/mon-eglise");
  if (!session) return <NotAllowed />;
  const [churches, subs, { envoye }] = await Promise.all([managedChurches(session), churchSubmissions(session), searchParams]);
  return (
    <div className="container-page max-w-4xl space-y-8 py-8">
      <div>
        <h2 className="font-display text-xl font-bold text-msa-ink">Mon église</h2>
        {churches.length === 0 ? (
          <p className="mt-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Aucune église ne vous est encore confiée. Demandez au gestionnaire des comptes de vous rattacher à votre église.</p>
        ) : (
          <p className="mt-1 text-sm text-slate-600">
            {churches.map((c, i) => <span key={c.id}>{i > 0 && ", "}<Link href={`/eglises/${c.slug}`} className="font-semibold text-msa-sky">{c.name}</Link></span>)}.
            {" "}Proposez vos programmes et vos annonces : le comité MSA les relit puis les publie sur le site et dans l&apos;application, avec une notification aux membres.
          </p>
        )}
      </div>
      {envoye && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Proposition envoyée au comité. Vous serez notifié de sa décision.</p>}
      {churches.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/admin/mon-eglise/nouveau?type=programme" className="card group flex gap-4 p-5 transition hover:shadow-lg">
            <CalendarPlus className="h-9 w-9 shrink-0 text-msa-blue" />
            <span><span className="block font-semibold text-msa-deep group-hover:underline">Proposer un programme</span><span className="text-sm text-slate-600">Culte, veillée, séminaire, conférence…</span></span>
          </Link>
          <Link href="/admin/mon-eglise/nouveau?type=annonce" className="card group flex gap-4 p-5 transition hover:shadow-lg">
            <Megaphone className="h-9 w-9 shrink-0 text-msa-gold" />
            <span><span className="block font-semibold text-msa-deep group-hover:underline">Proposer une annonce</span><span className="text-sm text-slate-600">Publiée dans les News MSA au nom de votre église.</span></span>
          </Link>
        </div>
      )}
      <section>
        <h3 className="text-lg font-semibold text-msa-deep">Mes propositions</h3>
        {subs.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucune proposition pour l&apos;instant.</p> : (
          <ul className="mt-3 divide-y divide-slate-100 rounded-2xl bg-white shadow-card">{subs.map((s) => (
            <li key={s.id} className="flex flex-wrap items-start gap-3 p-4">
              <SubmissionStatus s={s.status} />
              <div className="min-w-0 flex-1">
                {s.status === "soumis" ? <Link href={`/admin/mon-eglise/${s.id}`} className="font-semibold text-msa-deep hover:underline">{s.title}</Link>
                  : <p className="font-semibold text-msa-deep">{s.title}</p>}
                <p className="text-xs text-slate-500">
                  {s.kind === "programme" ? `Programme · ${EVENT_TYPE_LABELS[s.eventType ?? ""] ?? ""} · ${s.startsAt ? fmt(s.startsAt) : ""}` : "Annonce"} · {s.church}
                </p>
                {s.reviewNote && <p className="mt-1 text-sm text-slate-600">Mot du comité : {s.reviewNote}</p>}
              </div>
              {s.eventSlug && <Link href={`/programmes/${s.eventSlug}`} className="text-sm text-msa-sky">Voir →</Link>}
              {s.newsSlug && <Link href={`/news/${s.newsSlug}`} className="text-sm text-msa-sky">Voir →</Link>}
            </li>))}</ul>
        )}
      </section>
    </div>
  );
}
