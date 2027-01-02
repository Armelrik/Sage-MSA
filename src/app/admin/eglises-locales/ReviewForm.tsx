"use client";
import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { reviewSubmissionAction } from "./actions";

export function ReviewForm({ id }: { id: string }) {
  const [state, run, pending] = useActionState(reviewSubmissionAction, {});
  const router = useRouter();
  const decision = useRef<HTMLInputElement>(null);
  useEffect(() => { if (state.ok) router.refresh(); }, [state, router]);
  const pick = (d: "publier" | "refuser") => () => { if (decision.current) decision.current.value = d; };
  return (
    <form action={run} className="mt-4 space-y-2 border-t border-slate-100 pt-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="decision" ref={decision} defaultValue="" />
      <textarea name="note" className="input min-h-16" maxLength={1000} placeholder="Mot pour le responsable (obligatoire en cas de refus)" />
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={pick("publier")} disabled={pending} className="btn btn-primary">Publier</button>
        <button onClick={pick("refuser")} disabled={pending} className="btn btn-ghost text-red-700">Ne pas retenir</button>
        {state.error && <span role="alert" className="text-sm text-red-700">{state.error}</span>}
        {state.ok && <span role="status" className="text-sm text-emerald-700">{state.message}</span>}
      </div>
    </form>
  );
}
