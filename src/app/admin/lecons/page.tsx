import Link from "next/link";
import { Plus } from "lucide-react";
import { pageSession } from "@/lib/admin/guard";
import { adminQuestions, moderationQueue } from "@/lib/lessons";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { ModerateAnswer } from "./ModerateAnswer";

export const metadata = { title: "Leçons du culte — Administration" };
export const dynamic = "force-dynamic";

const fmt = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });

export default async function LessonsAdmin() {
  const session = await pageSession("lessons.manage", "/admin/lecons");
  if (!session) return <NotAllowed />;
  const [questions, queue] = await Promise.all([adminQuestions(session), moderationQueue(session)]);
  const now = Date.now();
  const state = (q: (typeof questions)[number]) =>
    q.status === "brouillon" ? ["Brouillon", "bg-slate-100 text-slate-600"]
      : Date.parse(q.opensAt) > now ? ["Programmée", "bg-blue-50 text-blue-700"]
      : q.open ? ["Ouverte", "bg-emerald-50 text-emerald-700"] : ["Close", "bg-msa-mist text-slate-600"];
  return (
    <div className="container-page max-w-5xl space-y-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-msa-ink">Leçons du culte</h2>
          <p className="text-sm text-slate-500">Chaque semaine, une question sur le dernier culte. Les membres répondent et votent ; les réponses paraissent aussitôt et vous pouvez masquer celles qui sont signalées.</p>
        </div>
        <Link href="/admin/lecons/nouveau" className="btn btn-primary"><Plus className="h-4 w-4" /> Nouvelle question</Link>
      </div>

      <section>
        <h3 className="text-lg font-semibold text-msa-deep">Réponses à examiner ({queue.length})</h3>
        {queue.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucune réponse signalée.</p> : (
          <ul className="mt-3 space-y-3">{queue.map((a) => (
            <li key={a.id} className="card p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className={`chip ${a.status === "masque" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>{a.status === "masque" ? "Masquée" : "Publiée"}</span>
                <span>{a.reportCount} signalement{a.reportCount > 1 ? "s" : ""}</span><span>·</span><span>{a.authorName}</span><span>·</span><span className="truncate">{a.question}</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-slate-800">{a.body}</p>
              <div className="mt-3"><ModerateAnswer id={a.id} hidden={a.status === "masque"} /></div>
            </li>))}</ul>
        )}
      </section>

      <section>
        <h3 className="text-lg font-semibold text-msa-deep">Questions</h3>
        {questions.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucune question. Créez la première : elle sera envoyée en notification aux membres à sa publication.</p> : (
          <ul className="mt-3 divide-y divide-slate-100 rounded-2xl bg-white shadow-card">{questions.map((q) => {
            const [label, cls] = state(q);
            return (
              <li key={q.id} className="flex flex-wrap items-center gap-3 p-4">
                <span className={`chip text-xs ${cls}`}>{label}</span>
                <Link href={`/admin/lecons/${q.id}`} className="min-w-0 flex-1 font-semibold text-msa-deep hover:underline">{q.title}</Link>
                <span className="text-xs text-slate-500">{fmt(q.opensAt)} → {fmt(q.closesAt)} · {q.answerCount} réponse{q.answerCount > 1 ? "s" : ""}</span>
                {q.status === "publie" && <Link href={`/lecons/${q.id}`} className="text-xs text-msa-sky">Voir →</Link>}
              </li>);
          })}</ul>
        )}
      </section>
    </div>
  );
}
