"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus, Search, Star, Trash2 } from "lucide-react";
import { usePersonal, uid, type Meditation } from "@/lib/personal";
import { parseRef, refHref } from "@/lib/bible/refs";

const SOAP = [
  { key: "scripture", letter: "S", title: "Scripture — Passage biblique", hint: "Recopiez le passage médité." },
  { key: "observation", letter: "O", title: "Observation — Ce que j'observe", hint: "Contexte, mots clés, ce que le texte dit." },
  { key: "application", letter: "A", title: "Application — Ce que j'en retiens", hint: "Enseignement retenu et application personnelle." },
  { key: "prayer", letter: "P", title: "Prayer — Ma prière", hint: "Sujets de prière et réponse à Dieu." },
] as const;

function blank(ref = "", text = ""): Meditation {
  return {
    id: uid(), title: ref ? `Méditation — ${ref}` : "Nouvelle méditation", date: new Date().toISOString().slice(0, 10), mode: "soap",
    passages: ref ? [ref] : [], scripture: text, observation: "", application: "", prayer: "", free: "", resolutions: "", favorite: false, updatedAt: new Date().toISOString(),
  };
}

export function Journal() {
  const params = useSearchParams();
  const { store, ready, update } = usePersonal();
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(false);

  // Ouverture depuis la Bible ou un témoignage : ?ref=…&text=…
  useEffect(() => {
    if (!ready) return;
    const ref = params.get("ref");
    if (ref && !currentId) {
      const m = blank(ref, params.get("text") ?? "");
      update((s) => ({ ...s, meditations: [m, ...s.meditations] }));
      setCurrentId(m.id);
    } else if (!currentId && store.meditations[0]) setCurrentId(store.meditations[0].id);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = store.meditations.find((m) => m.id === currentId);
  const list = useMemo(() => {
    const q = query.toLowerCase();
    return store.meditations.filter((m) => !q || JSON.stringify(m).toLowerCase().includes(q));
  }, [store.meditations, query]);

  const patch = (p: Partial<Meditation>) => {
    if (!current) return;
    update((s) => ({ ...s, meditations: s.meditations.map((m) => (m.id === current.id ? { ...m, ...p, updatedAt: new Date().toISOString() } : m)) }));
    setSaved(true);
  };
  useEffect(() => { if (saved) { const t = setTimeout(() => setSaved(false), 1200); return () => clearTimeout(t); } }, [saved]);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
      <aside className="space-y-3">
        <button className="btn btn-primary w-full" onClick={() => { const m = blank(); update((s) => ({ ...s, meditations: [m, ...s.meditations] })); setCurrentId(m.id); }}>
          <Plus className="h-4 w-4" /> Nouvelle méditation
        </button>
        <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">
          <Search className="h-4 w-4 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher dans mes notes" className="w-full text-sm outline-none" />
        </label>
        <ul className="space-y-2">
          {list.map((m) => (
            <li key={m.id}>
              <button onClick={() => setCurrentId(m.id)} className={`w-full rounded-xl p-3 text-left text-sm transition ${m.id === currentId ? "bg-msa-blue text-white" : "bg-white ring-1 ring-slate-200 hover:ring-msa-sky"}`}>
                <span className="flex items-center gap-1 font-semibold">{m.favorite && <Star className="h-3.5 w-3.5 fill-current" />} {m.title}</span>
                <span className="opacity-70">{m.date}{m.passages[0] ? ` · ${m.passages[0]}` : ""}</span>
              </button>
            </li>
          ))}
          {ready && !list.length && <li className="text-sm text-slate-500">Aucune méditation pour l&apos;instant.</li>}
        </ul>
      </aside>

      {current ? (
        <section className="card space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <input className="input min-w-0 basis-full text-lg font-semibold sm:basis-auto sm:flex-1" value={current.title} onChange={(e) => patch({ title: e.target.value })} aria-label="Titre" />
            <input type="date" className="input w-40" value={current.date} onChange={(e) => patch({ date: e.target.value })} aria-label="Date" />
            <button onClick={() => patch({ favorite: !current.favorite })} aria-label="Favori" className="p-2"><Star className={`h-5 w-5 ${current.favorite ? "fill-msa-gold text-msa-gold" : "text-slate-400"}`} /></button>
            <button onClick={() => { update((s) => ({ ...s, meditations: s.meditations.filter((m) => m.id !== current.id) })); setCurrentId(null); }} aria-label="Supprimer" className="p-2 text-slate-400 hover:text-red-600"><Trash2 className="h-5 w-5" /></button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {current.passages.map((p) => {
              const r = parseRef(p);
              return r ? <Link key={p} href={refHref(r)} className="chip chip-off text-xs">{p}</Link> : <span key={p} className="chip bg-msa-mist text-xs">{p}</span>;
            })}
            <PassageAdder onAdd={(p) => patch({ passages: [...new Set([...current.passages, p])] })} />
          </div>
          <div className="flex gap-2 text-sm">
            <button className={`chip ${current.mode === "soap" ? "chip-on" : "chip-off"}`} onClick={() => patch({ mode: "soap" })}>Méthode SOAP</button>
            <button className={`chip ${current.mode === "libre" ? "chip-on" : "chip-off"}`} onClick={() => patch({ mode: "libre" })}>Rédaction libre</button>
            <span className={`ml-auto self-center text-xs text-emerald-700 transition ${saved ? "opacity-100" : "opacity-0"}`}>Enregistré</span>
          </div>
          {current.mode === "soap" ? (
            SOAP.map((s) => (
              <div key={s.key}>
                <label className="label flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-msa-blue text-xs font-bold text-white">{s.letter}</span>{s.title}</label>
                <textarea className={`input min-h-24 ${s.key === "scripture" ? "scripture" : ""}`} placeholder={s.hint} value={current[s.key]} onChange={(e) => patch({ [s.key]: e.target.value })} />
              </div>
            ))
          ) : (
            <textarea className="input min-h-72" placeholder="Écrivez librement…" value={current.free} onChange={(e) => patch({ free: e.target.value })} />
          )}
          <div>
            <label className="label">Résolutions</label>
            <textarea className="input min-h-16" value={current.resolutions} onChange={(e) => patch({ resolutions: e.target.value })} />
          </div>
        </section>
      ) : (
        <section className="card flex items-center justify-center p-12 text-slate-500">Sélectionnez ou créez une méditation.</section>
      )}
    </div>
  );
}

function PassageAdder({ onAdd }: { onAdd: (p: string) => void }) {
  const [v, setV] = useState("");
  const r = parseRef(v);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (r) { onAdd(v.trim()); setV(""); } }} className="flex items-center gap-1">
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder="+ Jean 3:16" className="w-32 rounded-full border border-slate-200 px-3 py-1 text-xs outline-none focus:border-msa-sky" />
      {v && <button className="text-xs text-msa-sky disabled:text-slate-300" disabled={!r}>Ajouter</button>}
    </form>
  );
}
