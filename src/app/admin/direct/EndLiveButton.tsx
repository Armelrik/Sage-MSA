"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Square } from "lucide-react";
import { endLiveAction } from "./actions";

export function EndLiveButton() {
  const [state, run, pending] = useActionState(endLiveAction, {});
  const router = useRouter();
  useEffect(() => { if (state.ok) router.refresh(); }, [state, router]);
  return (
    <form action={run} onSubmit={(e) => { if (!confirm("Terminer le direct ? Le bandeau disparaît du site et de l'application.")) e.preventDefault(); }}>
      <button disabled={pending} className="btn bg-red-600 text-white hover:bg-red-700"><Square className="h-4 w-4 fill-white" /> {pending ? "…" : "Terminer le direct"}</button>
      {state.error && <p role="alert" className="mt-1 text-xs text-red-700">{state.error}</p>}
    </form>
  );
}
