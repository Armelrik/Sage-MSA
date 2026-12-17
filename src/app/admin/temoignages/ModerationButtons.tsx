"use client";
import { useState, useTransition } from "react";
import { moderateAction } from "./actions";
import type { TestimonyStatus } from "@/lib/types";

export function ModerationButtons({ id, next }: { id: string; next: { value: TestimonyStatus; label: string }[] }) {
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="mt-4 space-y-2">
      <input className="input" placeholder="Commentaire (historisé, visible du contributeur en cas de demande de complément)" value={comment} onChange={(e) => setComment(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        {next.map((n) => (
          <button key={n.value} disabled={pending} className={`btn px-4 py-1.5 ${n.value === "rejete" ? "bg-red-50 text-red-800" : n.value === "publie" ? "btn-gold" : "btn-ghost"}`}
            onClick={() => start(async () => { const r = await moderateAction(id, n.value, comment); setMsg(r.ok ? `→ ${n.label}${r.ok ? "" : ""}` : r.error ?? "Erreur"); })}>
            {n.label}
          </button>
        ))}
      </div>
      {msg && <p className="text-sm text-slate-600">{msg}</p>}
    </div>
  );
}
