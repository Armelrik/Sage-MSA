"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Sparkles, XCircle } from "lucide-react";
import { analyzeTrackAction, discoverAudiosAction, importAudioAction, organizeAction } from "@/app/admin/radio/actions";
import type { ProgramMode } from "@/lib/radio";
import { uploadAudio } from "@/lib/upload-client";

type Item = { url: string; title: string; pick: boolean; state?: "wait" | "ok" | "err"; note?: string; file?: File };

/** Durée lue par le navigateur dans les métadonnées du fichier. */
function probe(src: string): Promise<number | null> {
  return new Promise((resolve) => {
    const a = new Audio();
    a.preload = "metadata";
    const t = setTimeout(() => { a.src = ""; resolve(null); }, 25000);
    a.onloadedmetadata = () => { clearTimeout(t); const d = a.duration; a.src = ""; resolve(Number.isFinite(d) && d > 0 ? Math.round(d) : null); };
    a.onerror = () => { clearTimeout(t); resolve(null); };
    a.src = src;
  });
}

/**
 * Récupérer des audios (liens, flux podcast, archive.org, page web) puis les
 * ajouter un par un : durée lue ici, analyse Groq côté serveur.
 */
export function RadioImporter({ mode, groq }: { mode: ProgramMode; groq: boolean }) {
  const router = useRouter();
  const [source, setSource] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const set = (i: number, p: Partial<Item>) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...p } : x)));

  const find = async () => {
    setBusy(true); setMsg(null); setItems([]);
    const r = await discoverAudiosAction(source);
    setBusy(false);
    if (r.error) return setMsg(r.error);
    if (!r.items?.length) return setMsg("Tous ces fichiers sont déjà dans la grille.");
    setItems(r.items.map((x) => ({ ...x, pick: true })));
  };

  const pickFiles = (files: FileList | null) => {
    const list = [...(files ?? [])].filter((f) => f.type.startsWith("audio/") || /\.(mp3|m4a|aac|ogg|wav)$/i.test(f.name));
    setMsg(list.length ? null : "Choisissez des fichiers audio (MP3, M4A, OGG, WAV).");
    setItems(list.map((f) => ({ url: URL.createObjectURL(f), title: f.name.replace(/\.\w+$/, "").replace(/[_]+/g, " "), pick: true, file: f })));
  };

  const run = async () => {
    setBusy(true); setMsg(null);
    let done = 0;
    for (let i = 0; i < items.length; i++) {
      if (!items[i].pick || items[i].state === "ok") continue;
      set(i, { state: "wait", note: "Lecture de la durée…" });
      const d = await probe(items[i].url);
      if (!d) { set(i, { state: "err", note: "Fichier illisible (le lien doit ouvrir directement l'audio)." }); continue; }
      let url = items[i].url;
      const file = items[i].file;
      if (file) {
        try {
          set(i, { note: "Envoi… 0 %" });
          url = (await uploadAudio(file, (p) => set(i, { note: `Envoi… ${Math.round(p * 100)} %` }))).url;
        } catch (e) { set(i, { state: "err", note: (e as Error).message }); continue; }
      }
      set(i, { note: groq ? "Analyse par Groq…" : "Ajout…" });
      const r = await importAudioAction({ url, title: items[i].title, duration: d, siblings: items.filter((x) => x.pick).map((x) => x.title) });
      if (r.error) set(i, { state: "err", note: r.error });
      else { done++; set(i, { state: "ok", title: r.title ?? items[i].title, note: r.note }); }
    }
    if (done && mode !== "manuel") { const f = new FormData(); f.set("mode", mode); await organizeAction({}, f); }
    setBusy(false);
    setMsg(done ? `${done} piste${done > 1 ? "s" : ""} ajoutée${done > 1 ? "s" : ""}${mode !== "manuel" ? ", grille réorganisée" : ""}.` : "Aucune piste ajoutée.");
    router.refresh();
  };

  const picked = items.filter((x) => x.pick && x.state !== "ok").length;
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="label">Déposer des fichiers audio</span>
        <input type="file" accept="audio/*,.mp3,.m4a" multiple disabled={busy} className="input" onChange={(e) => pickFiles(e.target.files)} />
        <span className="mt-1 block text-xs text-slate-500">Stockés sur Sage MSA (Neon), jusqu&apos;à 300 Mo par fichier.</span>
      </label>
      <p className="text-center text-xs font-semibold uppercase tracking-wide text-slate-400">ou</p>
      <label className="block">
        <span className="label">Récupérer des audios en ligne</span>
        <textarea className="input min-h-24 font-mono text-xs" value={source} onChange={(e) => setSource(e.target.value)}
          placeholder={"https://archive.org/details/…\nou un flux podcast (RSS), une page web qui liste des MP3,\nou des liens directs, un par ligne"} />
        <span className="mt-1 block text-xs text-slate-500">
          Élément archive.org, flux de podcast, page web contenant des liens .mp3, ou liste de liens directs.
          {groq ? " Chaque fichier est écouté (premières minutes) et classé par Groq : type, thème, série et épisode, résumé." : ""}
        </span>
      </label>
      <button type="button" className="btn btn-ghost" disabled={busy || !source.trim()} onClick={find}>
        {busy && !items.length ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Rechercher les audios
      </button>
      {items.length > 0 && (
        <>
          <ul className="max-h-96 divide-y divide-slate-100 overflow-auto rounded-lg border border-slate-200">
            {items.map((x, i) => (
              <li key={x.url} className="flex items-start gap-3 px-3 py-2 text-sm">
                <input type="checkbox" className="mt-1" checked={x.pick} disabled={busy || x.state === "ok"} onChange={(e) => set(i, { pick: e.target.checked })} aria-label={`Importer ${x.title}`} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-msa-deep">{x.title}</p>
                  <p className={`truncate text-xs ${x.state === "err" ? "text-red-700" : "text-slate-500"}`}>{x.note ?? (x.file ? `${(x.file.size / 1048576).toFixed(1)} Mo` : x.url)}</p>
                </div>
                {x.state === "wait" && <Loader2 className="h-4 w-4 animate-spin text-msa-blue" />}
                {x.state === "ok" && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                {x.state === "err" && <XCircle className="h-4 w-4 text-red-600" />}
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-primary" disabled={busy || !picked} onClick={run}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {groq ? `Importer et analyser (${picked})` : `Importer (${picked})`}
          </button>
        </>
      )}
      {msg && <p role="status" className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{msg}</p>}
    </div>
  );
}

/** Analyse Groq des pistes déjà présentes (une à la fois). */
export function AnalyzeTracks({ ids, label }: { ids: string[]; label: string }) {
  const router = useRouter();
  const [state, setState] = useState<{ n: number; errors: string[] } | null>(null);
  const run = async () => {
    const errors: string[] = [];
    for (let i = 0; i < ids.length; i++) {
      setState({ n: i, errors });
      const r = await analyzeTrackAction(ids[i]);
      if (r.error) errors.push(r.error);
    }
    setState({ n: ids.length, errors });
    router.refresh();
  };
  const running = state && state.n < ids.length;
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" className="btn btn-ghost px-3 py-1.5 text-sm" disabled={!!running || !ids.length} onClick={run}>
        {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {running ? `Analyse ${state.n + 1}/${ids.length}…` : label}
      </button>
      {state && !running && state.errors.length > 0 && <span role="alert" className="text-xs text-red-700">{[...new Set(state.errors)].join(" ")}</span>}
    </span>
  );
}
