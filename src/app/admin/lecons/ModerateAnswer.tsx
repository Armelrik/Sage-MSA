"use client";
import { useActionState } from "react";
import { moderateAnswerAction } from "./actions";

export function ModerateAnswer({ id, hidden }: { id: string; hidden: boolean }) {
  const [state, run, pending] = useActionState(moderateAnswerAction, {});
  return (
    <form action={run} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={hidden ? "publier" : "masquer"} />
      <button disabled={pending} className={`btn px-3 py-1 text-xs ${hidden ? "btn-primary" : "btn-ghost"}`}>{hidden ? "Rétablir" : "Masquer"}</button>
      {state.error && <span role="alert" className="text-xs text-red-700">{state.error}</span>}
      {state.ok && <span role="status" className="text-xs text-emerald-700">{state.message}</span>}
    </form>
  );
}
