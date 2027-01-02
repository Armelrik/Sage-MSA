"use client";
import { useActionState, useRef } from "react";
import { moderatePrayerAction } from "./actions";

// La décision passe par un champ caché réglé au clic : le bouton cliqué n'est pas
// transmis de façon fiable avec une action de formulaire.
export function ModerateButtons({ id, hidden, compact }: { id: string; hidden: boolean; compact?: boolean }) {
  const [state, run, pending] = useActionState(moderatePrayerAction, {});
  const action = useRef<HTMLInputElement>(null);
  const btn = (value: string, label: string, cls: string, confirmMsg?: string) => (
    <button disabled={pending} className={`btn ${cls} ${compact ? "px-3 py-1 text-xs" : ""}`}
      onClick={(e) => {
        if (confirmMsg && !confirm(confirmMsg)) { e.preventDefault(); return; }
        if (action.current) action.current.value = value;
      }}>{label}</button>
  );
  return (
    <form action={run} className={`flex flex-wrap items-center gap-2 ${compact ? "" : "mt-3"}`}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" ref={action} defaultValue="" />
      {hidden ? btn("publier", "Rétablir", "btn-primary") : btn("masquer", "Masquer", "btn-ghost")}
      {!compact && btn("supprimer", "Supprimer", "bg-red-700 text-white hover:bg-red-800", "Supprimer définitivement ce sujet ?")}
      {state.error && <span role="alert" className="text-xs text-red-700">{state.error}</span>}
      {state.ok && <span role="status" className="text-xs text-emerald-700">{state.message}</span>}
    </form>
  );
}
