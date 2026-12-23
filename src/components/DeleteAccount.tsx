"use client";
import { useActionState } from "react";
import { Trash2 } from "lucide-react";
import { deleteAccountAction } from "@/app/connexion/actions";

/** Suppression définitive du compte (mot de passe + saisie de confirmation). */
export function DeleteAccount() {
  const [state, run, pending] = useActionState(deleteAccountAction, {});
  return (
    <details className="card border border-red-100 p-5">
      <summary className="flex cursor-pointer items-center gap-2 font-semibold text-red-700"><Trash2 className="h-4 w-4" /> Supprimer mon compte</summary>
      <div className="mt-3 space-y-2 text-sm text-slate-600">
        <p>La suppression est définitive. Elle efface votre compte, vos préférences, vos notes et notifications, vos témoignages non publiés et vos fichiers privés.</p>
        <p>Les témoignages déjà publiés avec votre accord restent en ligne sous le nom choisi à la publication, sans vos coordonnées. Pour les retirer aussi, écrivez au comité avant de supprimer votre compte.</p>
      </div>
      <form action={run} className="mt-4 space-y-3">
        <label className="block"><span className="label">Mot de passe</span><input className="input" type="password" name="password" required autoComplete="current-password" /></label>
        <label className="block"><span className="label">Tapez SUPPRIMER pour confirmer</span><input className="input" name="confirm" required autoComplete="off" /></label>
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        <button className="btn bg-red-700 text-white hover:bg-red-800" disabled={pending}>{pending ? "…" : "Supprimer définitivement"}</button>
      </form>
    </details>
  );
}
