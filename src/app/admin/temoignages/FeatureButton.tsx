"use client";
import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import { featureAction } from "./actions";

/** Mettre un témoignage publié à la une de l'accueil, ou l'en retirer. */
export function FeatureButton({ id, featured }: { id: string; featured: boolean }) {
  const [on, setOn] = useState(featured);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button type="button" disabled={pending} aria-pressed={on}
        className={`btn px-3 py-1 text-xs ${on ? "btn-gold" : "btn-ghost"}`}
        onClick={() => start(async () => { const r = await featureAction(id, !on); if (r.ok) { setOn(!on); setErr(null); } else setErr(r.error ?? "Erreur"); })}>
        <Star className={`h-3.5 w-3.5 ${on ? "fill-msa-deep" : ""}`} /> {on ? "À la une" : "Mettre à la une"}
      </button>
      {err && <span className="text-xs text-red-700">{err}</span>}
    </span>
  );
}
