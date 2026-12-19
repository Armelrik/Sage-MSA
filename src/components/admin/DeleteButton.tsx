"use client";
import { useActionState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

type State = { ok?: boolean; error?: string; redirect?: string };

/** Suppression avec confirmation. */
export function DeleteButton({ action, id, confirm: question, label = "Supprimer" }: {
  action: (prev: State, form: FormData) => Promise<State>; id: string; confirm: string; label?: string;
}) {
  const [state, run, pending] = useActionState(action, {});
  const [, start] = useTransition();
  const router = useRouter();
  useEffect(() => { if (state.redirect) router.push(state.redirect); }, [state, router]);
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" className="inline-flex items-center gap-1 text-sm text-red-700 underline disabled:opacity-50" disabled={pending}
        onClick={() => {
          if (!window.confirm(question)) return;
          const f = new FormData();
          f.set("id", id);
          start(() => run(f));
        }}>
        <Trash2 className="h-4 w-4" /> {pending ? "Suppression…" : label}
      </button>
      {state.error && <span role="alert" className="text-xs text-red-700">{state.error}</span>}
    </span>
  );
}
