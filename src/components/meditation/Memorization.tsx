"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3, Eye, EyeOff, GraduationCap, Plus, RefreshCw, Target, Trash2 } from "lucide-react";
import { usePersonal, uid, type MemoItem } from "@/lib/personal";
import { isDue, LEVEL_LABELS, maskWords, newCard, recallScore, review, scoreToGrade, type Grade } from "@/lib/srs";
import { ProgressRing } from "@/components/ProgressRing";

type Mode = "apprendre" | "reviser" | "test" | "progression";

export function Memorization({ verseOfDay }: { verseOfDay: { ref: string; text: string; href: string } }) {
  const { store, update, ready } = usePersonal();
  const [mode, setMode] = useState<Mode>("apprendre");
  const [listId, setListId] = useState("default");
  const items = store.memoItems.filter((i) => listId === "all" || i.listId === listId);
  const due = store.memoItems.filter((i) => isDue(i.card));
  const mastered = store.memoItems.filter((i) => i.card.level === "maitrise").length;

  const addVerseOfDay = () =>
    update((s) => s.memoItems.some((m) => m.ref === verseOfDay.ref) ? s : { ...s, memoItems: [...s.memoItems, { id: uid(), listId, ref: verseOfDay.ref, href: verseOfDay.href, text: verseOfDay.text, card: newCard() }] });

  const grade = (item: MemoItem, g: Grade) =>
    update((s) => ({ ...s, memoItems: s.memoItems.map((m) => (m.id === item.id ? { ...m, card: review(m.card, g) } : m)) }));

  return (
    <div className="mt-6 space-y-6">
      <div className="overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-black/5">
        <p className="bg-gradient-to-r from-msa-blue to-msa-sky px-5 py-2 text-sm font-semibold text-white">Mon verset du jour</p>
        <div className="flex flex-col items-center gap-3 p-6 text-center sm:flex-row sm:text-left">
          <div className="flex-1">
            <p className="scripture text-xl font-semibold text-msa-deep">« {verseOfDay.text} »</p>
            <p className="mt-1 text-slate-600">{verseOfDay.ref}</p>
          </div>
          <button className="btn btn-primary" onClick={addVerseOfDay}><Plus className="h-4 w-4" /> Mémoriser</button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {([["apprendre", "Apprendre", GraduationCap, "text-msa-violet"], ["reviser", `Réviser${due.length ? ` (${due.length})` : ""}`, RefreshCw, "text-emerald-600"], ["test", "Test", Target, "text-pink-600"], ["progression", "Progression", BarChart3, "text-msa-sky"]] as const).map(([k, label, Icon, c]) => (
          <button key={k} onClick={() => setMode(k)} className={`card flex flex-col items-center gap-1 p-3 text-sm ${mode === k ? "ring-2 ring-msa-sky" : ""}`}>
            <Icon className={`h-7 w-7 ${c}`} /> {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select className="input w-auto" value={listId} onChange={(e) => setListId(e.target.value)} aria-label="Liste">
          <option value="all">Toutes les listes</option>
          {store.memoLists.map((l) => <option key={l.id} value={l.id}>{l.name} ({store.memoItems.filter((i) => i.listId === l.id).length})</option>)}
        </select>
        <button className="btn btn-ghost px-3 py-1.5" onClick={() => {
          const name = prompt("Nom de la nouvelle liste (ex. Force et persévérance)");
          if (name) { const id = uid(); update((s) => ({ ...s, memoLists: [...s.memoLists, { id, name }] })); setListId(id); }
        }}><Plus className="h-4 w-4" /> Créer une liste</button>
      </div>

      {ready && !store.memoItems.length && (
        <p className="card p-6 text-center text-slate-500">Aucun verset à mémoriser. Ajoutez le verset du jour ou sélectionnez un verset dans la <Link className="text-msa-sky underline" href="/bible">Bible</Link> puis « Mémoriser ».</p>
      )}

      {mode === "apprendre" && items.map((i) => <LearnCard key={i.id} item={i} onRemove={() => update((s) => ({ ...s, memoItems: s.memoItems.filter((m) => m.id !== i.id) }))} />)}
      {mode === "reviser" && (due.length ? <ReviewCard key={due[0].id} item={due[0]} onGrade={(g) => grade(due[0], g)} /> : ready && store.memoItems.length > 0 && <p className="card p-6 text-center text-slate-500">Rien à réviser pour le moment. Revenez plus tard !</p>)}
      {mode === "test" && items.map((i) => <TestCard key={i.id} item={i} onGrade={(g) => grade(i, g)} />)}
      {mode === "progression" && (
        <div className="card p-6">
          <div className="flex items-center gap-6">
            <ProgressRing value={store.memoItems.length ? (mastered / store.memoItems.length) * 100 : 0} size={110} />
            <div><p className="text-sm text-slate-500">Versets maîtrisés</p><p className="text-3xl font-bold text-msa-deep">{mastered} / {store.memoItems.length}</p></div>
          </div>
          <ul className="mt-6 divide-y divide-slate-100">
            {store.memoItems.map((i) => (
              <li key={i.id} className="flex items-center justify-between py-2 text-sm">
                <span>{i.ref}</span>
                <span className="text-slate-500">{LEVEL_LABELS[i.card.level]} · prochaine révision {new Date(i.card.dueAt).toLocaleDateString("fr-FR")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function LearnCard({ item, onRemove }: { item: MemoItem; onRemove: () => void }) {
  const [ratio, setRatio] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const masked = useMemo(() => maskWords(item.text, ratio, item.ref.length), [item.text, ratio, item.ref]);
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <Link href={item.href} className="font-semibold text-msa-sky">{item.ref}</Link>
        <div className="flex items-center gap-1">
          <span className="chip bg-msa-mist text-xs">{LEVEL_LABELS[item.card.level]}</span>
          <button onClick={() => setHidden(!hidden)} aria-label={hidden ? "Afficher" : "Masquer"} className="p-2">{hidden ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}</button>
          <button onClick={onRemove} aria-label="Retirer" className="p-2 text-slate-400"><Trash2 className="h-5 w-5" /></button>
        </div>
      </div>
      {hidden ? <p className="scripture italic text-slate-400">Texte masqué — récitez-le de mémoire.</p> : (
        <p className="scripture">
          {masked.tokens.map((t, i) => masked.hidden.includes(i) && !revealed.has(i)
            ? <button key={i} onClick={() => setRevealed(new Set(revealed).add(i))} className="mx-0.5 inline-block min-w-12 rounded bg-msa-blue/10 px-1 text-transparent">{t}</button>
            : <span key={i}>{t}</span>)}
        </p>
      )}
      <div className="mt-4 flex items-center gap-3 text-sm">
        <span>Masquer des mots</span>
        <input type="range" min={0} max={1} step={0.25} value={ratio} onChange={(e) => { setRatio(Number(e.target.value)); setRevealed(new Set()); }} />
        <span className="text-slate-500">{Math.round(ratio * 100)} %</span>
      </div>
    </div>
  );
}

function ReviewCard({ item, onGrade }: { item: MemoItem; onGrade: (g: Grade) => void }) {
  const [show, setShow] = useState(false);
  return (
    <div className="card p-6 text-center">
      <p className="text-lg font-semibold text-msa-deep">{item.ref}</p>
      {show ? <p className="scripture mt-4">{item.text}</p> : <button className="btn btn-ghost mt-4" onClick={() => setShow(true)}>Afficher le verset</button>}
      {show && (
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button className="btn bg-red-50 text-red-800" onClick={() => onGrade(1)}>À revoir</button>
          <button className="btn bg-amber-50 text-amber-800" onClick={() => onGrade(3)}>Difficile</button>
          <button className="btn bg-emerald-50 text-emerald-800" onClick={() => onGrade(4)}>Correct</button>
          <button className="btn bg-sky-50 text-sky-800" onClick={() => onGrade(5)}>Facile</button>
        </div>
      )}
    </div>
  );
}

function TestCard({ item, onGrade }: { item: MemoItem; onGrade: (g: Grade) => void }) {
  const [answer, setAnswer] = useState("");
  const [score, setScore] = useState<number | null>(null);
  return (
    <form className="card p-5" onSubmit={(e) => { e.preventDefault(); const s = recallScore(item.text, answer); setScore(s); onGrade(scoreToGrade(s)); }}>
      <p className="font-semibold text-msa-deep">Reconstituez {item.ref}</p>
      <textarea className="input scripture mt-3 min-h-24" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Écrivez le verset de mémoire…" />
      <div className="mt-3 flex items-center gap-3">
        <button className="btn btn-primary" disabled={!answer.trim()}>Vérifier</button>
        {score !== null && <span className={`font-semibold ${score >= 0.9 ? "text-emerald-700" : score >= 0.6 ? "text-amber-700" : "text-red-700"}`}>{Math.round(score * 100)} % correct</span>}
      </div>
      {score !== null && <p className="scripture mt-3 rounded-lg bg-msa-mist p-3 text-sm">{item.text}</p>}
    </form>
  );
}
