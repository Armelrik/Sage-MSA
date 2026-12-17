"use client";
import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import type { ReadingPlan } from "@/lib/types";
import { usePersonal } from "@/lib/personal";
import { parseRef, refHref } from "@/lib/bible/refs";
import { ProgressRing } from "@/components/ProgressRing";

export function ReadingPlans({ plans }: { plans: ReadingPlan[] }) {
  const { store, update } = usePersonal();
  const [open, setOpen] = useState<string | null>(null);
  const progress = (slug: string) => store.plans.find((p) => p.planSlug === slug);
  const all: (ReadingPlan & { custom?: boolean })[] = [
    ...store.customPlans.map((c) => ({ ...c, totalDays: c.days.length, custom: true })),
    ...plans,
  ];

  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-2">
      {all.map((plan) => {
        const p = progress(plan.slug);
        const pct = p ? (p.completed.length / plan.totalDays) * 100 : 0;
        const nextDay = plan.days.find((d) => !p?.completed.includes(d.day));
        return (
          <div key={plan.id} className="card p-5">
            <div className="flex items-start gap-4">
              <ProgressRing value={pct} size={80} stroke={8} />
              <div className="flex-1">
                <p className="text-lg font-semibold text-msa-deep">{plan.title}{plan.custom ? <span className="ml-2 rounded-full bg-msa-mist px-2 py-0.5 align-middle text-xs font-medium text-msa-sky">Personnel</span> : null}</p>
                <p className="text-sm text-slate-500">{plan.description}</p>
                {p ? <p className="mt-1 text-sm">Jour {nextDay?.day ?? plan.totalDays} sur {plan.totalDays}</p> : null}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {!p ? (
                <button className="btn btn-primary" onClick={() => update((s) => ({ ...s, plans: [...s.plans, { planSlug: plan.slug, startedOn: new Date().toISOString().slice(0, 10), completed: [], reminders: false }] }))}>Rejoindre le plan</button>
              ) : (
                <>
                  <button className="btn btn-ghost" onClick={() => setOpen(open === plan.slug ? null : plan.slug)}>{open === plan.slug ? "Masquer" : "Continuer ma lecture"}</button>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.reminders} onChange={(e) => update((s) => ({ ...s, plans: s.plans.map((x) => (x.planSlug === plan.slug ? { ...x, reminders: e.target.checked } : x)) }))} /> Rappels</label>
                  <button className="ml-auto text-xs text-slate-400 underline" onClick={() => {
                    if (plan.custom && !window.confirm("Supprimer ce plan personnel ?")) return;
                    update((s) => ({ ...s, plans: s.plans.filter((x) => x.planSlug !== plan.slug), customPlans: s.customPlans.filter((c) => c.slug !== plan.slug) }));
                  }}>{plan.custom ? "Supprimer" : "Quitter"}</button>
                </>
              )}
            </div>
            {p && open === plan.slug && (
              <ol className="mt-4 max-h-80 space-y-1 overflow-y-auto pr-2">
                {plan.days.map((d) => {
                  const done = p.completed.includes(d.day);
                  return (
                    <li key={d.day} className={`flex items-center gap-3 rounded-lg px-2 py-1.5 ${d.day === nextDay?.day ? "bg-amber-50" : ""}`}>
                      <button aria-label={done ? "Marquer non lu" : "Marquer lu"} onClick={() => update((s) => ({ ...s, plans: s.plans.map((x) => (x.planSlug === plan.slug ? { ...x, completed: done ? x.completed.filter((c) => c !== d.day) : [...x.completed, d.day] } : x)) }))}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-1 ${done ? "bg-emerald-600 text-white ring-emerald-600" : "ring-slate-300"}`}>
                        {done && <Check className="h-4 w-4" />}
                      </button>
                      <span className="w-14 text-xs text-slate-500">Jour {d.day}</span>
                      <span className="flex flex-wrap gap-x-2 text-sm">
                        {d.readings.map((r) => { const ref = parseRef(r); return ref ? <Link key={r} href={refHref(ref)} className="text-msa-sky hover:underline">{r}</Link> : <span key={r}>{r}</span>; })}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        );
      })}
    </div>
  );
}
