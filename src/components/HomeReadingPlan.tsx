"use client";
import Link from "next/link";
import { usePersonal } from "@/lib/personal";
import { ProgressRing } from "./ProgressRing";

export function HomeReadingPlan({ plans }: { plans: { slug: string; title: string; totalDays: number }[] }) {
  const { store, ready } = usePersonal();
  const active = store.plans[0];
  const plan = active && [...plans, ...store.customPlans.map((c) => ({ ...c, totalDays: c.days.length }))].find((p) => p.slug === active.planSlug);
  return (
    <div className="card p-5">
      <p className="mb-4 text-lg font-semibold text-msa-deep">Mon plan de lecture</p>
      {ready && plan ? (
        <div className="flex items-center gap-5">
          <ProgressRing value={(active.completed.length / plan.totalDays) * 100} />
          <div>
            <p className="font-semibold">{plan.title}</p>
            <p className="text-sm text-slate-500">Jour {Math.min(active.completed.length + 1, plan.totalDays)} sur {plan.totalDays}</p>
            <Link href="/meditation/plans" className="btn btn-ghost mt-3 px-4 py-1.5">Continuer ma lecture</Link>
          </div>
        </div>
      ) : (
        <div>
          <p className="text-sm text-slate-600">Lisez la Bible en un an, les Évangiles en 30 jours, ou étudiez la prière et la foi.</p>
          <Link href="/meditation/plans" className="btn btn-ghost mt-3 px-4 py-1.5">Choisir un plan</Link>
        </div>
      )}
    </div>
  );
}
