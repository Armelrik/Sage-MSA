"use client";
import Link from "next/link";
import { usePersonal } from "@/lib/personal";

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
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold text-msa-deep">Ma progression</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map((s) => <Link key={s.label} href={s.href} className="card p-4"><p className="text-2xl font-bold text-msa-blue">{s.value}</p><p className="text-sm text-slate-500">{s.label}</p></Link>)}
      </div>
      <p className="mt-3 text-xs text-slate-500">Ces données sont privées et conservées sur cet appareil ; elles sont synchronisées dans votre compte lorsque la base Neon est active.</p>
    </section>
  );
}
