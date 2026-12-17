"use client";
import Link from "next/link";
import { Flame } from "lucide-react";
import { activityStreak, usePersonal } from "@/lib/personal";

export function PersonalSummary() {
  const { store, ready } = usePersonal();
  if (!ready) return null;
  const stats = [
    { label: "Méditations", value: store.meditations.length, href: "/meditation/journal" },
    { label: "Notes", value: store.notes.length, href: "/meditation/favoris" },
    { label: "Versets favoris", value: store.favorites.length, href: "/meditation/favoris" },
    { label: "Versets à mémoriser", value: store.memoItems.length, href: "/meditation/memorisation" },
    { label: "Maîtrisés", value: store.memoItems.filter((m) => m.card.level === "maitrise").length, href: "/meditation/memorisation" },
    { label: "Plans suivis", value: store.plans.length, href: "/meditation/plans" },
  ];
  const streak = activityStreak(store);
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-msa-deep">Ma progression</h2>
        <span className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-800">
          <Flame className="h-4 w-4" /> {streak} jour{streak > 1 ? "s" : ""} d&apos;affilée
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map((s) => <Link key={s.label} href={s.href} className="card p-4"><p className="text-2xl font-bold text-msa-blue">{s.value}</p><p className="text-sm text-slate-500">{s.label}</p></Link>)}
      </div>
      <p className="mt-3 text-xs text-slate-500">Ces données sont privées : elles sont enregistrées dans votre compte et synchronisées entre vos appareils.</p>
    </section>
  );
}
