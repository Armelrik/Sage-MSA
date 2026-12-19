"use client";
import { useActionState, useEffect, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";

type State = { ok?: boolean; error?: string; message?: string; redirect?: string };

/**
 * Formulaire d'administration : les champs gardent leur saisie en cas d'erreur,
 * message de résultat, redirection éventuelle après enregistrement.
 */
export function AdminForm({ action, children, submitLabel = "Enregistrer", extra, className = "" }: {
  action: (prev: State, form: FormData) => Promise<State>;
  children: ReactNode;
  submitLabel?: string;
  extra?: ReactNode;
  className?: string;
}) {
  const [state, run, pending] = useActionState(action, {});
  const [, start] = useTransition();
  const router = useRouter();
  useEffect(() => {
    if (state.redirect) router.push(state.redirect);
    else if (state.ok) router.refresh();
  }, [state, router]);
  return (
    <form
      className={`space-y-5 ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (submitter?.name) data.set(submitter.name, submitter.value);
        start(() => run(data));
      }}
    >
      {children}
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{state.message}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" disabled={pending}>{pending ? "Enregistrement…" : submitLabel}</button>
        {extra}
      </div>
    </form>
  );
}
