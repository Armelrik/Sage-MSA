import Link from "next/link";
import { Trophy } from "lucide-react";
import type { LeaderRow } from "@/lib/lessons";

const TONES = ["bg-msa-gold text-msa-deep", "bg-slate-300 text-slate-800", "bg-amber-700 text-white"];

/** Classement des membres : rang, nom, église, points. La ligne du membre connecté est soulignée. */
export function Leaderboard({ rows, title, more }: { rows: LeaderRow[]; title: string; more?: string }) {
  return (
    <section className="card p-5">
      <h2 className="flex items-center gap-2 font-semibold text-msa-deep"><Trophy className="h-5 w-5 text-msa-gold" /> {title}</h2>
      {rows.length === 0 ? <p className="mt-3 text-sm text-slate-500">Personne n&apos;a encore marqué de points sur cette période. Proposez la première leçon !</p> : (
        <ol className="mt-3 space-y-1.5">
          {rows.map((r) => (
            <li key={r.userId} className={`flex items-center gap-3 rounded-xl px-2 py-1.5 ${r.me ? "bg-msa-gold/15 ring-1 ring-msa-gold/40" : ""}`}>
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${TONES[r.rank - 1] ?? "bg-msa-mist text-slate-600"}`}>{r.rank}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-msa-deep">{r.me ? `${r.name} (vous)` : r.name}</span>
                <span className="block truncate text-xs text-slate-500">{[r.church, `${r.answers} leçon${r.answers > 1 ? "s" : ""}`, r.podiums ? `${r.podiums} retenue${r.podiums > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="text-sm font-bold tabular-nums text-msa-blue">{r.points.toLocaleString("fr-FR")} pts</span>
            </li>
          ))}
        </ol>
      )}
      {more && <Link href={more} className="mt-3 block text-sm font-semibold text-msa-sky hover:underline">Voir le classement complet →</Link>}
    </section>
  );
}
