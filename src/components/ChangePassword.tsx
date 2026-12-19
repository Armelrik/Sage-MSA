"use client";
import { useActionState } from "react";
import { KeyRound } from "lucide-react";
import { changePasswordAction } from "@/app/connexion/actions";

export function ChangePassword() {
  const [state, run, pending] = useActionState(changePasswordAction, {});
  return (
    <details className="card p-5">
      <summary className="flex cursor-pointer items-center gap-2 font-semibold text-msa-deep"><KeyRound className="h-4 w-4" /> Changer mon mot de passe</summary>
      <form action={run} className="mt-4 space-y-3">
        <label className="block"><span className="label">Mot de passe actuel</span><input className="input" type="password" name="current" required autoComplete="current-password" /></label>
        <label className="block"><span className="label">Nouveau mot de passe (10 caractères minimum)</span><input className="input" type="password" name="next" required minLength={10} autoComplete="new-password" /></label>
        <label className="block"><span className="label">Confirmer</span><input className="input" type="password" name="confirm" required minLength={10} autoComplete="new-password" /></label>
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state.ok && <p role="status" className="text-sm text-emerald-700">Mot de passe changé. Vos autres appareils sont déconnectés.</p>}
        <button className="btn btn-primary" disabled={pending}>{pending ? "…" : "Changer"}</button>
      </form>
    </details>
  );
}
