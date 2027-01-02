"use client";
import { useActionState, useEffect, useRef } from "react";
import { PenLine } from "lucide-react";
import { saveAnswerAction, type AnswerState } from "@/app/lecons/actions";

/** Proposer (ou modifier) sa leçon pour la question en cours. */
export function AnswerForm({ questionId, current }: { questionId: string; current?: string }) {
  const [state, action, pending] = useActionState<AnswerState, FormData>(saveAnswerAction.bind(null, questionId), {});
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (state.ok && !current && ref.current) ref.current.value = ""; }, [state, current]);
  return (
    <form action={action} className="card space-y-3 p-5">
      <label htmlFor="lecon-body" className="flex items-center gap-2 font-semibold text-msa-deep"><PenLine className="h-4 w-4" /> {current ? "Modifier ma leçon" : "Ma leçon"}</label>
      <textarea id="lecon-body" ref={ref} name="body" required minLength={20} maxLength={1500} defaultValue={current} className="input min-h-32"
        placeholder="Qu'avez-vous retenu ? Une vérité, un verset, une décision pour votre vie…" />
      <div className="flex items-center gap-3">
        <button className="btn btn-gold" disabled={pending}>{current ? "Enregistrer" : "Proposer ma leçon"}</button>
        <span className="text-xs text-slate-500">Une réponse par personne, modifiable jusqu&apos;à la clôture. +10 points.</span>
      </div>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-emerald-700">Merci ! Votre leçon est publiée.</p>}
    </form>
  );
}
