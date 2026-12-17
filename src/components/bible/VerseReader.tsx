"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Brain, Copy, Heart, Highlighter, NotebookPen, PenSquare, Share2, Users, X } from "lucide-react";
import { usePersonal, uid } from "@/lib/personal";
import { newCard } from "@/lib/srs";

type Line = { verse: number; text: string };

const COLORS = [
  { name: "Jaune", cls: "bg-yellow-200/70" },
  { name: "Bleu", cls: "bg-sky-200/70" },
  { name: "Vert", cls: "bg-emerald-200/70" },
  { name: "Rose", cls: "bg-pink-200/70" },
];

export function VerseReader(props: {
  bookOsis: string; bookName: string; chapter: number; version: string; verses: Line[];
  compare: { name: string; verses: Line[] } | null; highlight: [number, number] | null; linkedVerses: number[]; canonicalHref: string;
}) {
  const { bookOsis, bookName, chapter, version, verses, compare, highlight, linkedVerses, canonicalHref } = props;
  const router = useRouter();
  const { store, update } = usePersonal();
  const [selected, setSelected] = useState<number[]>(highlight ? range(highlight[0], highlight[1]) : []);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteBody, setNoteBody] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const key = (v: number) => `${bookOsis}.${chapter}.${v}`;
  const highlights = useMemo(() => new Map(store.highlights.map((h) => [h.key, h.color])), [store.highlights]);
  const notes = useMemo(() => new Map(store.notes.map((n) => [n.key, n])), [store.notes]);
  const favs = useMemo(() => new Set(store.favorites.map((f) => f.key)), [store.favorites]);
  const linked = new Set(linkedVerses);

  // Historique de lecture
  useEffect(() => {
    update((s) => ({
      ...s,
      history: [{ href: canonicalHref, label: `${bookName} ${chapter}`, at: new Date().toISOString() }, ...s.history.filter((h) => h.href !== canonicalHref)].slice(0, 30),
    }));
  }, [canonicalHref, bookName, chapter, update]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const sorted = [...selected].sort((a, b) => a - b);
  const refLabel = sorted.length ? `${bookName} ${chapter}:${sorted[0]}${sorted.length > 1 ? `-${sorted[sorted.length - 1]}` : ""}` : "";
  const selectedText = verses.filter((l) => selected.includes(l.verse)).map((l) => l.text).join(" ");
  const anchorHref = sorted.length ? `${canonicalHref}?hl=${sorted[0]}${sorted.length > 1 ? `-${sorted[sorted.length - 1]}` : ""}#v${sorted[0]}` : canonicalHref;

  const toggle = (v: number) => setSelected((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]));

  const actions = {
    highlight: (color: string) => {
      update((s) => ({ ...s, highlights: [...s.highlights.filter((h) => !selected.map(key).includes(h.key)), ...(color ? selected.map((v) => ({ key: key(v), color })) : [])] }));
      setToast(color ? "Passage souligné" : "Soulignement retiré");
    },
    copy: async () => {
      await navigator.clipboard.writeText(`« ${selectedText} » — ${refLabel} (${version})`);
      setToast("Passage copié");
    },
    share: async () => {
      const url = `${location.origin}${anchorHref}`;
      const text = `« ${selectedText} » — ${refLabel} (${version})`;
      if (navigator.share) await navigator.share({ title: refLabel, text, url }).catch(() => {});
      else { await navigator.clipboard.writeText(`${text}\n${url}`); setToast("Lien copié"); }
      fetch("/api/share", { method: "POST", body: JSON.stringify({ entity: "verse", key: key(sorted[0]) }) }).catch(() => {});
    },
    favorite: () => {
      const k = key(sorted[0]);
      update((s) => ({ ...s, favorites: favs.has(k) ? s.favorites.filter((f) => f.key !== k) : [{ key: k, ref: refLabel, text: selectedText, addedAt: new Date().toISOString() }, ...s.favorites] }));
      setToast(favs.has(k) ? "Retiré des favoris" : "Ajouté aux favoris");
    },
    note: () => { setNoteBody(notes.get(key(sorted[0]))?.body ?? ""); setNoteOpen(true); },
    memorize: () => {
      update((s) => ({ ...s, memoItems: [...s.memoItems.filter((m) => m.ref !== refLabel), { id: uid(), listId: "default", ref: refLabel, href: anchorHref, text: selectedText, card: newCard() }] }));
      setToast("Ajouté à la mémorisation");
    },
    meditate: () => router.push(`/meditation/journal?ref=${encodeURIComponent(refLabel)}&text=${encodeURIComponent(selectedText)}`),
  };

  const rows = compare ? alignRows(verses, compare.verses) : verses.map((l) => ({ verse: l.verse, a: l.text, b: undefined as string | undefined }));

  return (
    <div className="relative">
      {compare && (
        <div className="mb-2 grid grid-cols-2 gap-6 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <span>{version}</span><span>{compare.name}</span>
        </div>
      )}
      <div className="space-y-1">
        {rows.map(({ verse, a, b }) => {
          const k = key(verse);
          const color = highlights.get(k);
          const isSel = selected.includes(verse);
          return (
            <div key={verse} id={`v${verse}`} className={`scroll-mt-28 ${compare ? "grid grid-cols-2 gap-6" : ""}`}>
              <p
                onClick={() => toggle(verse)}
                className={`scripture cursor-pointer rounded-lg px-2 py-1 transition ${isSel ? "bg-amber-100 ring-1 ring-amber-300" : color ?? "hover:bg-white"}`}
              >
                <sup className="mr-1.5 font-sans text-xs font-bold text-msa-sky">{verse}</sup>
                {a ?? <span className="italic text-slate-400">—</span>}
                {linked.has(verse) && <Users className="ml-1.5 inline h-3.5 w-3.5 text-msa-violet" aria-label="Relié à un témoignage" />}
                {notes.has(k) && <NotebookPen className="ml-1.5 inline h-3.5 w-3.5 text-msa-gold" aria-label="Note" />}
              </p>
              {compare && <p className="scripture rounded-lg px-2 py-1 text-slate-700">{b ?? <span className="text-sm italic text-slate-400">Texte non disponible dans cette traduction</span>}</p>}
            </div>
          );
        })}
        {!rows.length && <p className="text-slate-500">Aucun verset disponible pour ce chapitre dans cette traduction.</p>}
      </div>

      {selected.length > 0 && (
        <div className="fixed inset-x-2 bottom-20 z-50 mx-auto max-w-2xl rounded-2xl bg-white p-3 shadow-2xl ring-1 ring-slate-200 lg:bottom-6">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="font-semibold text-msa-deep">{refLabel}</p>
            <button onClick={() => setSelected([])} aria-label="Fermer"><X className="h-5 w-5 text-slate-400" /></button>
          </div>
          <div className="grid grid-cols-4 gap-1 text-[11px] sm:grid-cols-8">
            <Action icon={Highlighter} label="Souligner" onClick={() => actions.highlight(COLORS[0].cls)} />
            <Action icon={Copy} label="Copier" onClick={actions.copy} />
            <Action icon={Share2} label="Partager" onClick={actions.share} />
            <Action icon={Heart} label={favs.has(key(sorted[0])) ? "Favori ✓" : "Favori"} onClick={actions.favorite} />
            <Action icon={NotebookPen} label="Note" onClick={actions.note} />
            <Action icon={PenSquare} label="Méditer" onClick={actions.meditate} />
            <Action icon={Brain} label="Mémoriser" onClick={actions.memorize} />
            <Link href="#associes" onClick={(e) => { e.preventDefault(); document.querySelector("aside")?.scrollIntoView({ behavior: "smooth" }); }} className="flex flex-col items-center gap-1 rounded-lg p-2 hover:bg-msa-mist">
              <Users className="h-5 w-5 text-msa-blue" /> Associés
            </Link>
          </div>
          <div className="mt-2 flex items-center gap-2 px-1">
            {COLORS.map((c) => <button key={c.name} aria-label={`Surligner en ${c.name}`} onClick={() => actions.highlight(c.cls)} className={`h-6 w-6 rounded-full ring-1 ring-slate-300 ${c.cls}`} />)}
            <button onClick={() => actions.highlight("")} className="ml-1 text-xs text-slate-500 underline">Effacer</button>
          </div>
          {noteOpen && (
            <form className="mt-3 space-y-2" onSubmit={(e) => {
              e.preventDefault();
              const k = key(sorted[0]);
              update((s) => ({ ...s, notes: [...s.notes.filter((n) => n.key !== k), ...(noteBody.trim() ? [{ key: k, ref: refLabel, body: noteBody, updatedAt: new Date().toISOString() }] : [])] }));
              setNoteOpen(false);
              setToast("Note enregistrée");
            }}>
              <textarea className="input min-h-24" value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Ma note personnelle (privée)" autoFocus />
              <button className="btn btn-primary">Enregistrer la note</button>
            </form>
          )}
        </div>
      )}
      {toast && <div role="status" className="fixed left-1/2 top-24 z-50 -translate-x-1/2 rounded-full bg-msa-deep px-4 py-2 text-sm text-white shadow-lg">{toast}</div>}
    </div>
  );
}

function Action({ icon: Icon, label, onClick }: { icon: React.ComponentType<{ className?: string }>; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1 rounded-lg p-2 hover:bg-msa-mist">
      <Icon className="h-5 w-5 text-msa-blue" /> {label}
    </button>
  );
}

function range(a: number, b: number) {
  return Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
}

function alignRows(a: Line[], b: Line[]) {
  const all = [...new Set([...a.map((l) => l.verse), ...b.map((l) => l.verse)])].sort((x, y) => x - y);
  const ma = new Map(a.map((l) => [l.verse, l.text]));
  const mb = new Map(b.map((l) => [l.verse, l.text]));
  return all.map((verse) => ({ verse, a: ma.get(verse), b: mb.get(verse) }));
}
