import Link from "next/link";
import { CalendarClock, MessageSquareQuote, PlayCircle, Star } from "lucide-react";
import type { Session } from "@/lib/auth";
import { leaderboard, leaderboardVisibility, listAnswers, myPoints, POINTS_RULES, type LessonQuestion } from "@/lib/lessons";
import { AnswerCard } from "./AnswerCard";
import { AnswerForm } from "./AnswerForm";
import { Leaderboard } from "./Leaderboard";
import { LeaderboardVisibility } from "./LeaderboardVisibility";

const fmt = (d: string) => new Date(d).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });

/** Une question, ses réponses, le formulaire et le classement. */
export async function QuestionView({ q, session, order }: { q: LessonQuestion; session: Session | null; order: "votes" | "recentes" }) {
  const member = Boolean(session && !session.demo);
  const [answers, board, points, visible] = await Promise.all([
    listAnswers(session, q.id, order), leaderboard(session, "semaine", 10), myPoints(session), leaderboardVisibility(session),
  ]);
  const mine = answers.find((a) => a.mine);
  const myVotes = answers.filter((a) => a.votedByMe).length;
  const podiumOf = (id: string) => {
    const ranked = [...answers].filter((a) => a.status === "publie" && a.voteCount > 0).sort((x, y) => y.voteCount - x.voteCount);
    const a = ranked.find((x) => x.id === id);
    return a && a.rank && a.rank <= 3 ? a.rank : undefined;
  };
  const base = `/lecons/${q.id}`;
  return (
    <>
      <section className="bg-gradient-to-br from-msa-deep via-msa-blue to-msa-violet py-10 text-white">
        <div className="container-page">
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-msa-gold"><MessageSquareQuote className="h-4 w-4" /> Leçons du culte</p>
          <h1 className="mt-2 max-w-4xl text-3xl font-bold leading-tight sm:text-4xl">{q.title}</h1>
          {q.context && <p className="mt-3 max-w-3xl whitespace-pre-line text-white/85">{q.context}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/80">
            <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-4 w-4" /> {q.open ? `Réponses et votes jusqu'au ${fmt(q.closesAt)}` : `Close le ${fmt(q.closesAt)}`}</span>
            {q.event && <Link href={`/programmes/${q.event.slug}`} className="underline-offset-2 hover:underline">Culte : {q.event.name}</Link>}
            {q.clip && <Link href={`/extraits/${q.clip.slug}`} className="inline-flex items-center gap-1 underline-offset-2 hover:underline"><PlayCircle className="h-4 w-4" /> Revoir la prédication</Link>}
            <span>{q.answerCount} leçon{q.answerCount > 1 ? "s" : ""} proposée{q.answerCount > 1 ? "s" : ""}</span>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-8 py-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {q.open && (member ? <AnswerForm questionId={q.id} current={mine?.body} /> : (
            <div className="card p-5 text-center">
              <p className="text-slate-700">Connectez-vous pour proposer votre leçon et voter pour celles qui vous édifient.</p>
              <Link href={`/connexion?next=${base}`} className="btn btn-primary mt-3">Se connecter</Link>
            </div>
          ))}
          {!q.open && <p className="rounded-xl bg-msa-mist p-4 text-sm text-slate-600">Cette question est close. Les trois leçons les plus votées sont retenues et rapportent des points bonus à leurs auteurs.</p>}

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <h2 className="section-title mr-auto">Les leçons des membres</h2>
            {q.open && member && <span className="text-xs text-slate-500">Vos votes : {myVotes} / 3</span>}
            <Link href={`${base}`} className={`chip ${order === "votes" ? "chip-on" : "chip-off"}`}>Les plus votées</Link>
            <Link href={`${base}?tri=recentes`} className={`chip ${order === "recentes" ? "chip-on" : "chip-off"}`}>Les plus récentes</Link>
          </div>
          {answers.length === 0 ? <p className="card p-8 text-center text-slate-500">Aucune leçon pour l&apos;instant. Soyez le premier à partager ce que vous avez retenu.</p>
            : answers.map((a) => <AnswerCard key={a.id} a={a} open={q.open} canVote={member} podium={podiumOf(a.id)} />)}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {points && (
            <section className="card bg-gradient-to-br from-msa-gold/20 to-white p-5">
              <h2 className="flex items-center gap-2 font-semibold text-msa-deep"><Star className="h-5 w-5 text-msa-gold" /> Mes points</h2>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                {([["Semaine", points.semaine], ["Mois", points.mois], ["Total", points.total]] as const).map(([l, v]) => (
                  <div key={l} className="rounded-xl bg-white p-2 ring-1 ring-slate-200"><dd className="text-xl font-bold tabular-nums text-msa-blue">{v}</dd><dt className="text-xs text-slate-500">{l}</dt></div>
                ))}
              </dl>
              <p className="mt-2 text-xs text-slate-600">{points.answers} leçon{points.answers > 1 ? "s" : ""} proposée{points.answers > 1 ? "s" : ""} · {points.podiums} retenue{points.podiums > 1 ? "s" : ""}</p>
              <div className="mt-3"><LeaderboardVisibility visible={visible} /></div>
            </section>
          )}
          {member ? <Leaderboard rows={board} title="Classement de la semaine" more="/lecons/classement" />
            : <p className="card p-5 text-sm text-slate-600">Le classement des membres est visible une fois connecté.</p>}
          <section className="card p-5">
            <h2 className="font-semibold text-msa-deep">Comment gagner des points</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {POINTS_RULES.map(([l, p]) => <li key={l} className="flex justify-between gap-3"><span className="text-slate-600">{l}</span><span className="font-semibold tabular-nums text-msa-blue">+{p}</span></li>)}
            </ul>
            <p className="mt-3 text-xs text-slate-500">Une réponse signalée 3 fois est masquée et examinée par le comité. Les réponses retenues sont les trois plus votées à la clôture.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
