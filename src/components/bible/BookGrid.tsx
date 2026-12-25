"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { BOOKS } from "@/lib/bible/books";
import { countRead, nextUnread, readColor, readVersions, TOTAL_CHAPTERS } from "@/lib/bible/reading";
import { lastReadVersion, useReads } from "@/lib/useReads";

/** Livres de la Bible avec, pour la traduction choisie, la part des chapitres déjà lus. */
export function BookGrid() {
  const { map, ready, synced } = useReads();
  const versions = readVersions();
  const [version, setVersion] = useState("lsg");
  useEffect(() => { const v = lastReadVersion(); if (v && readVersions().some((x) => x.code === v)) setVersion(v); }, []);
  const color = readColor(version);
  const total = countRead(map, version);
  const anything = Object.keys(map).length > 0;
  const qs = version === "lsg" ? "" : `?v=${version}`;

  return (
    <>
      {ready && anything && (
        <section className="mb-8 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
          <h2 className="font-semibold text-msa-deep">Ma lecture</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {versions.map((v) => {
              const n = countRead(map, v.code);
              return (
                <button key={v.code} type="button" onClick={() => setVersion(v.code)} aria-pressed={v.code === version}
                  className="chip" style={v.code === version ? { background: readColor(v.code), color: "white" } : { boxShadow: `inset 0 0 0 1.5px ${readColor(v.code)}`, color: readColor(v.code) }}>
                  {v.short}{n ? ` · ${n}` : ""}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-slate-600">
            {total} chapitre{total > 1 ? "s" : ""} lu{total > 1 ? "s" : ""} sur {TOTAL_CHAPTERS} en {versions.find((v) => v.code === version)?.name}.
            {" "}Un livre ouvre sur le premier chapitre que vous n&apos;avez pas encore lu.
            {!synced && " Lecture gardée sur cet appareil."}
          </p>
        </section>
      )}
      {(["AT", "NT"] as const).map((t) => (
        <section key={t} className="mb-10">
          <h2 className="section-title mb-4">{t === "AT" ? "Ancien Testament" : "Nouveau Testament"}</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {BOOKS.filter((b) => b.testament === t).map((b) => {
              const n = countRead(map, version, b.osis);
              const all = n === b.chapters;
              return (
                <Link key={b.osis} href={`/bible/${b.slug}/${n ? nextUnread(map, version, b.osis) : 1}${qs}`}
                  className="card relative overflow-hidden px-3 py-2.5 text-sm font-medium hover:ring-msa-sky"
                  style={all ? { boxShadow: `inset 0 0 0 2px ${color}` } : undefined}>
                  {b.name} <span className="text-xs text-slate-400">· {n ? `${n}/${b.chapters}` : b.chapters}</span>
                  {n > 0 && <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-slate-100"><span className="block h-full" style={{ width: `${(n / b.chapters) * 100}%`, background: color }} /></span>}
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
