"use client";
import { useActionState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, UserX, UserCheck } from "lucide-react";
import { resetPasswordAction, toggleDisabledAction } from "./actions";

export function UserActions({ id, disabled, self }: { id: string; disabled: boolean; self: boolean }) {
  const [reset, runReset, resetting] = useActionState(resetPasswordAction, {});
  const [toggle, runToggle, toggling] = useActionState(toggleDisabledAction, {});
  const [, start] = useTransition();
  const router = useRouter();
  useEffect(() => { if (toggle.ok) router.refresh(); }, [toggle, router]);
  const send = (fn: (f: FormData) => void, question: string) => {
    if (!window.confirm(question)) return;
    const f = new FormData();
    f.set("id", id);
    start(() => fn(f));
  };
  return (
    <div className="card space-y-4 p-5">
      <h3 className="font-semibold text-msa-deep">Accès au compte</h3>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-ghost" disabled={resetting}
          onClick={() => send(runReset, "Générer un mot de passe provisoire ? L'ancien ne fonctionnera plus et la personne sera déconnectée partout.")}>
          <KeyRound className="h-4 w-4" /> Réinitialiser le mot de passe
        </button>
        {!self && (
          <button type="button" className={`btn ${disabled ? "btn-ghost" : "border border-red-200 bg-red-50 text-red-800"}`} disabled={toggling}
            onClick={() => send(runToggle, disabled ? "Réactiver ce compte ?" : "Suspendre ce compte ? La personne sera déconnectée immédiatement.")}>
            {disabled ? <><UserCheck className="h-4 w-4" /> Réactiver le compte</> : <><UserX className="h-4 w-4" /> Suspendre le compte</>}
          </button>
        )}
      </div>
      {reset.password && (
        <div role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          <p>Mot de passe provisoire, à transmettre de vive voix ou par message privé (il ne sera plus affiché) :</p>
          <p className="mt-2 select-all font-mono text-lg font-bold tracking-wide">{reset.password}</p>
          <p className="mt-2">La personne pourra le changer dans « Mon espace ».</p>
        </div>
      )}
      {[reset.error, toggle.error].filter(Boolean).map((e) => <p key={e} role="alert" className="text-sm text-red-700">{e}</p>)}
      {toggle.message && <p role="status" className="text-sm text-emerald-700">{toggle.message}</p>}
    </div>
  );
}
