"use client";
import { useActionState, useEffect, useRef } from "react";
import { Send } from "lucide-react";
import { createPrayerAction } from "@/app/priere/actions";
import { PRAYER_CATEGORY_LABELS } from "@/lib/labels";

export function PrayerForm() {
  const [state, run, pending] = useActionState(createPrayerAction, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={run} className="card space-y-3 p-5">
      <h2 className="font-semibold text-msa-deep">Partager un sujet de prière</h2>
      <textarea name="body" required minLength={10} maxLength={1000} className="input min-h-28" placeholder="Pour quoi voulez-vous que les membres prient avec vous ?" />
      <div className="flex flex-wrap items-center gap-3">
        <select name="category" className="input w-auto" defaultValue="autre" aria-label="Catégorie">
          {Object.entries(PRAYER_CATEGORY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="anonymous" /> Publier anonymement</label>
        <button className="btn btn-primary ml-auto" disabled={pending}><Send className="h-4 w-4" /> {pending ? "…" : "Publier"}</button>
      </div>
      <p className="text-xs text-slate-500">Visible uniquement par les membres connectés. Évitez les détails trop personnels (noms, diagnostics précis).</p>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-emerald-700">Votre sujet est publié. Les membres peuvent maintenant prier avec vous.</p>}
    </form>
  );
}
