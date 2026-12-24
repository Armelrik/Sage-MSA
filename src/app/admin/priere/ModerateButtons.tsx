"use client";
import { useActionState } from "react";
import { moderatePrayerAction } from "./actions";

export function ModerateButtons({ id, hidden, compact }: { id: string; hidden: boolean; compact?: boolean }) {
  const [state, run, pending] = useActionState(moderatePrayerAction, {});
  const btn = (action: string, label: string, cls: string, confirmMsg?: string) => (
    <button name="action" value={action} disabled={pending} className={`btn ${cls} ${compact ? "px-3 py-1 text-xs" : ""}`}
      onClick={(e) => { if (confirmMsg && !confirm(confirmMsg)) e.preventDefault(); }}>{label}</button>
  );
  return (
    <form action={run} className={`flex flex-wrap items-center gap-2 ${compact ? "" : "mt-3"}`}>
      <input type="hidden" name="id" value={id} />
      {hidden ? btn("publier", "Rétablir", "btn-primary") : btn("masquer", "Masquer", "btn-ghost")}
      {!compact && btn("supprimer", "Supprimer", "bg-red-700 text-white hover:bg-red-800", "Supprimer définitivement ce sujet ?")}
      {state.error && <span role="alert" className="text-xs text-red-700">{state.error}</span>}
      {state.ok && <span role="status" className="text-xs text-emerald-700">{state.message}</span>}
    </form>
  );
}
