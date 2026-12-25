"use client";
import Link from "next/link";
import { BookOpenCheck, Check } from "lucide-react";
import { readColor, readIn, readVersions, isRead } from "@/lib/bible/reading";
import { markChapter, useReads } from "@/lib/useReads";

type Props = { osis: string; slug: string; bookName: string; chapter: number; chapters: number; version: string; query: string };

/** Fin de chapitre : « J'ai lu ce chapitre » et carte des chapitres du livre, colorés par traduction. */
export function ReadingTracker({ osis, slug, bookName, chapter, chapters, version, query }: Props) {
  const { map, ready, synced } = useReads();
  const done = isRead(map, version, osis, chapter);
  const versions = readVersions();
  const short = versions.find((v) => v.code === version)?.short ?? version.toUpperCase();
  const used = versions.filter((v) => v.code === version || (map[v.code]?.[osis]?.length ?? 0) > 0);
  const count = map[version]?.[osis]?.length ?? 0;

  return (
    <section className="mt-8 rounded-2xl bg-white p-5 ring-1 ring-slate-200" aria-label="Ma lecture">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!ready} onClick={() => markChapter(version, osis, chapter, !done)} aria-pressed={done}
          className="btn" style={done ? { background: readColor(version), color: "white" } : { boxShadow: `inset 0 0 0 2px ${readColor(version)}`, color: readColor(version) }}>
          {done ? <Check className="h-4 w-4" /> : <BookOpenCheck className="h-4 w-4" />}
          {done ? `Lu en ${short}` : "J'ai lu ce chapitre"}
        </button>
        <p className="text-sm text-slate-500">
          {done ? "Touchez à nouveau pour retirer la marque." : "Marquez-le pour vous y retrouver la prochaine fois."}
          {ready && !synced && " Gardé sur cet appareil ; connectez-vous pour le retrouver partout."}
        </p>
      </div>

      <h2 className="mt-5 mb-2 flex flex-wrap items-baseline gap-x-2 font-semibold text-msa-deep">
        {bookName} <span className="text-sm font-normal text-slate-500">{count} chapitre{count > 1 ? "s" : ""} sur {chapters} lu{count > 1 ? "s" : ""} en {short}</span>
      </h2>
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: chapters }, (_, i) => i + 1).map((c) => {
          const inV = readIn(map, osis, c);
          const mine = inV.includes(version);
          const others = inV.filter((v) => v !== version);
          return (
            <Link key={c} href={`/bible/${slug}/${c}${query}`} aria-current={c === chapter ? "page" : undefined}
              aria-label={`Chapitre ${c}${inV.length ? `, lu en ${inV.map((v) => versions.find((x) => x.code === v)?.short ?? v).join(", ")}` : ""}`}
              className={`relative flex h-9 w-10 flex-col items-center justify-center rounded-lg text-sm font-semibold ${c === chapter ? "ring-2 ring-msa-deep ring-offset-1" : ""} ${mine ? "text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
              style={mine ? { background: readColor(version) } : undefined}>
              {c}
              {others.length > 0 && (
                <span className="absolute bottom-0.5 flex gap-0.5">
                  {others.map((v) => <span key={v} className="h-1.5 w-1.5 rounded-full ring-1 ring-white" style={{ background: readColor(v) }} />)}
                </span>
              )}
            </Link>
          );
        })}
      </div>
      {used.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          {used.map((v) => (
            <li key={v.code} className="flex items-center gap-1.5">
              <span className={v.code === version ? "h-3 w-3 rounded" : "h-2 w-2 rounded-full"} style={{ background: readColor(v.code) }} />
              {v.code === version ? `Lu en ${v.short} (traduction affichée)` : `Lu en ${v.short}`}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
