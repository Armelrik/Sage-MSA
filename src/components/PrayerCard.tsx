"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Flag, HandHeart, Trash2 } from "lucide-react";
import type { PrayerRequest } from "@/lib/types";
import { PRAYER_CATEGORY_LABELS } from "@/lib/labels";
import { answerAction, deleteAction, prayAction, reportAction } from "@/app/priere/actions";

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return m <= 1 ? "à l'instant" : `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  return d < 30 ? `il y a ${d} j` : new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
};

/** Un sujet de prière avec « Je prie pour toi », signalement et actions de l'auteur. */
export function PrayerCard({ p, link = true }: { p: PrayerRequest; link?: boolean }) {
  const [count, setCount] = useState(p.prayerCount);
  const [prayed, setPrayed] = useState(p.prayedToday);
  const [reported, setReported] = useState(p.reportedByMe);
  const [answering, setAnswering] = useState(false);
  const [note, setNote] = useState("");
  const [gone, setGone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (gone) return null;

  const pray = () => {
    if (prayed) return;
    setPrayed(true); setCount((n) => n + 1);
    start(async () => {
      const r = await prayAction(p.id);
      if (r.error) { setPrayed(false); setCount((n) => n - 1); setError(r.error); } else if (r.prayerCount) setCount(r.prayerCount);
    });
  };

  return (
    <article className={`card p-5 ${p.answeredAt ? "ring-1 ring-emerald-200" : ""}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        <span className="font-semibold text-msa-deep">{p.authorName}</span>
        {p.church && <><span>·</span><span>{p.church}</span></>}
        <span>·</span><span>{ago(p.createdAt)}</span>
        <span className="chip ml-auto bg-msa-mist">{PRAYER_CATEGORY_LABELS[p.category] ?? p.category}</span>
      </div>
      {p.status === "masque" && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-900">Masqué en attente de vérification par le comité.</p>}
      {link ? <Link href={`/priere/${p.id}`} className="mt-3 block whitespace-pre-line leading-7 text-slate-800">{p.body}</Link>
        : <p className="mt-3 whitespace-pre-line leading-7 text-slate-800">{p.body}</p>}
      {p.answeredAt && (
        <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
          <p className="flex items-center gap-1.5 font-semibold"><CheckCircle2 className="h-4 w-4" /> Prière exaucée — gloire à Dieu !</p>
          {p.answerNote && <p className="mt-1 whitespace-pre-line">{p.answerNote}</p>}
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={pray} disabled={prayed || pending || p.mine} aria-pressed={prayed}
          className={`btn ${prayed ? "bg-msa-gold/20 text-msa-deep" : "btn-gold"} disabled:opacity-100`}>
          <HandHeart className="h-4 w-4" /> {p.mine ? "Votre sujet" : prayed ? "Vous priez pour ce sujet" : "Je prie pour toi"}
        </button>
        <span className="text-sm text-slate-600">{count === 0 ? "Soyez le premier à prier" : `${count} prière${count > 1 ? "s" : ""}`}</span>
        <span className="ml-auto flex items-center gap-1">
          {p.mine && !p.answeredAt && <button className="btn btn-ghost px-3 py-1 text-xs" onClick={() => setAnswering((v) => !v)}><CheckCircle2 className="h-3.5 w-3.5" /> Exaucée</button>}
          {p.mine && <button className="btn btn-ghost px-3 py-1 text-xs" aria-label="Supprimer" onClick={() => confirm("Supprimer ce sujet de prière ?") && start(async () => { const r = await deleteAction(p.id); if (r.error) setError(r.error); else setGone(true); })}><Trash2 className="h-3.5 w-3.5" /></button>}
          {!p.mine && (reported ? <span className="text-xs text-slate-400">Signalé</span> :
            <button className="btn btn-ghost px-3 py-1 text-xs text-slate-500" onClick={() => {
              const reason = prompt("Pourquoi ce sujet est-il inapproprié ? (facultatif)");
              if (reason === null) return;
              start(async () => { const r = await reportAction(p.id, reason); if (r.error) setError(r.error); else setReported(true); });
            }}><Flag className="h-3.5 w-3.5" /> Signaler</button>)}
        </span>
      </div>
      {answering && (
        <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await answerAction(p.id, note); if (r.error) setError(r.error); else setAnswering(false); }); }}>
          <textarea className="input min-h-20" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Racontez en quelques mots comment Dieu a répondu (facultatif)" />
          <button className="btn btn-primary" disabled={pending}>Marquer comme exaucée</button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </article>
  );
}
