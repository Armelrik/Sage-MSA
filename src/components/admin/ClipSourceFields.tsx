"use client";
import { useState } from "react";
import { Loader2, Wand2 } from "lucide-react";
import { youtubeInfoAction } from "@/app/admin/extraits/actions";

/** Lien de la vidéo, titre (avec remplissage YouTube) et découpage. */
export function ClipSourceFields({ url: initialUrl, title: initialTitle, full, start, end, fullDuration }: {
  url: string; title: string; full: boolean; start: string; end: string; fullDuration: string;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [title, setTitle] = useState(initialTitle);
  const [mode, setMode] = useState(full ? "full" : "extract");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="label">Lien de la vidéo (YouTube ou Facebook)</span>
        <div className="flex gap-2">
          <input className="input" name="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
          <button type="button" className="btn btn-ghost shrink-0 px-3" disabled={busy || !url} title="Récupérer le titre depuis YouTube"
            onClick={async () => {
              setBusy(true); setNote("");
              const r = await youtubeInfoAction(url);
              setBusy(false);
              if (r.title) { setTitle(r.title); setNote("Titre récupéré depuis YouTube."); } else setNote(r.error ?? "");
            }}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} <span className="hidden sm:inline">Titre YouTube</span>
          </button>
        </div>
        {note && <span className="mt-1 block text-xs text-slate-500">{note}</span>}
      </label>
      <label className="block">
        <span className="label">Titre</span>
        <input className="input" name="title" required minLength={3} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <fieldset>
        <legend className="label">Vidéo publiée</legend>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="radio" name="mode" value="full" checked={mode === "full"} onChange={() => setMode("full")} /> Vidéo intégrale</label>
          <label className="flex items-center gap-2"><input type="radio" name="mode" value="extract" checked={mode === "extract"} onChange={() => setMode("extract")} /> Extrait (début et fin)</label>
        </div>
      </fieldset>
      {mode === "full" ? (
        <label className="block max-w-xs">
          <span className="label">Durée (facultatif)</span>
          <input className="input" name="fullDuration" defaultValue={fullDuration} placeholder="2:43:09" />
        </label>
      ) : (
        <div className="grid max-w-md gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">Début</span><input className="input" name="start" defaultValue={start} placeholder="1:02:30" required /></label>
          <label className="block"><span className="label">Fin</span><input className="input" name="end" defaultValue={end} placeholder="1:10:00" /></label>
        </div>
      )}
    </div>
  );
}
