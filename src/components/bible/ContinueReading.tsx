"use client";
import Link from "next/link";
import { History } from "lucide-react";
import { usePersonal } from "@/lib/personal";

export function ContinueReading() {
  const { store, ready } = usePersonal();
  const recent = store.history.filter((h) => h.href.startsWith("/bible/")).slice(0, 6);
  if (!ready || !recent.length) return null;
  return (
    <section className="mb-8">
      <h2 className="mb-3 flex items-center gap-2 font-semibold text-msa-deep"><History className="h-5 w-5" /> Reprendre la lecture</h2>
      <div className="flex flex-wrap gap-2">
        {recent.map((h) => <Link key={h.href} href={h.href} className="chip chip-off">{h.label}</Link>)}
      </div>
    </section>
  );
}
