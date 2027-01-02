"use client";
import { useState, useTransition } from "react";
import { Flag, Medal, ThumbsUp, Trash2 } from "lucide-react";
import type { LessonAnswer } from "@/lib/lessons";
import { deleteAnswerAction, reportAnswerAction, voteAction } from "@/app/lecons/actions";

const MEDALS = ["", "bg-msa-gold text-msa-deep", "bg-slate-300 text-slate-800", "bg-amber-700 text-white"];
const PLACE = ["", "1re place", "2e place", "3e place"];

/** Une réponse : vote « Cette leçon m'édifie », signalement, suppression par l'auteur. */
export function AnswerCard({ a, open, canVote, podium }: { a: LessonAnswer; open: boolean; canVote: boolean; podium?: number }) {
  const [count, setCount] = useState(a.voteCount);
  const [voted, setVoted] = useState(a.votedByMe);
  const [reported, setReported] = useState(a.reportedByMe);
  const [gone, setGone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (gone) return null;

  const toggle = () => {
    const on = !voted;
    setVoted(on); setCount((n) => n + (on ? 1 : -1)); setError(null);
    start(async () => {
      const r = await voteAction(a.id, on);
      if (r.error) { setVoted(!on); setCount((n) => n - (on ? 1 : -1)); setError(r.error); } else if (r.voteCount !== undefined) setCount(r.voteCount);
    });
  };

  return (
    <article className={`card p-5 ${podium ? "ring-2 ring-msa-gold/60" : ""} ${a.mine ? "bg-msa-mist/60" : ""}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        {podium ? <span className={`chip flex items-center gap-1 px-2 py-0.5 font-semibold ${MEDALS[podium]}`}><Medal className="h-3.5 w-3.5" /> {open ? `En tête · ${podium}` : `Retenue · ${PLACE[podium]}`}</span> : null}
        <span className="font-semibold text-msa-deep">{a.mine ? "Votre réponse" : a.authorName}</span>
        {a.church && <><span>·</span><span>{a.church}</span></>}
      </div>
      {a.status === "masque" && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-900">Masquée en attente de vérification.</p>}
      <p className="mt-3 whitespace-pre-line leading-7 text-slate-800">{a.body}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {a.mine ? (
          <span className="chip inline-flex items-center gap-1.5 bg-white text-sm text-slate-600 ring-1 ring-slate-200"><ThumbsUp className="h-4 w-4" /> {count} vote{count > 1 ? "s" : ""}</span>
        ) : (
          <button onClick={toggle} disabled={!open || !canVote || pending} aria-pressed={voted}
            title={!canVote ? "Connectez-vous pour voter" : !open ? "Les votes sont clos" : undefined}
            className={`btn ${voted ? "btn-gold" : "bg-white text-msa-deep ring-1 ring-msa-gold/60 hover:bg-msa-gold/10"} disabled:opacity-70`}>
            <ThumbsUp className={`h-4 w-4 ${voted ? "fill-msa-deep" : ""}`} /> {voted ? "Vous avez voté" : "Cette leçon m'édifie"} · {count}
          </button>
        )}
        <span className="ml-auto flex items-center gap-1">
          {a.mine && open && <button className="btn btn-ghost px-3 py-1 text-xs" aria-label="Supprimer ma réponse"
            onClick={() => confirm("Supprimer votre réponse ? Ses votes seront perdus.") && start(async () => { const r = await deleteAnswerAction(a.id); if (r.error) setError(r.error); else setGone(true); })}>
            <Trash2 className="h-3.5 w-3.5" /></button>}
          {!a.mine && canVote && (reported ? <span className="text-xs text-slate-400">Signalée</span> :
            <button className="btn btn-ghost px-3 py-1 text-xs text-slate-500" onClick={() => {
              const reason = prompt("Pourquoi cette réponse est-elle inappropriée ? (facultatif)");
              if (reason === null) return;
              start(async () => { const r = await reportAnswerAction(a.id, reason); if (r.error) setError(r.error); else setReported(true); });
            }}><Flag className="h-3.5 w-3.5" /> Signaler</button>)}
        </span>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </article>
  );
}
