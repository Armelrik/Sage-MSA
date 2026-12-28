"use client";
import { useState } from "react";
import { parseDuration, RADIO_KINDS, RADIO_THEMES, toClock } from "@/lib/radio";

type Clip = { id: string; title: string; audioUrl: string };

/**
 * Champs d'une piste de la radio. La durée est lue dans le fichier audio
 * lui-même (le navigateur charge ses métadonnées) ; on peut la corriger.
 */
export function RadioTrackFields({ track, clips }: {
  track?: { id: string; title: string; artist: string; kind: string; src: string; duration: number; clipId: string | null;
    theme: string | null; series: string | null; part: number | null; summary: string | null };
  clips: Clip[];
}) {
  const [title, setTitle] = useState(track?.title ?? "");
  const [url, setUrl] = useState(track?.src ?? "");
  const [clipId, setClipId] = useState(track?.clipId ?? "");
  const [duration, setDuration] = useState(track ? toClock(track.duration) : "");
  const [probe, setProbe] = useState<"" | "loading" | "ok" | "fail">("");

  const detect = (src: string) => {
    if (!/^(https:\/\/|\/api\/media\/)\S+$/.test(src)) return;
    setProbe("loading");
    const a = new Audio();
    a.preload = "metadata";
    const done = (ok: boolean) => { a.src = ""; setProbe(ok ? "ok" : "fail"); };
    a.onloadedmetadata = () => {
      if (Number.isFinite(a.duration) && a.duration > 0) { setDuration(toClock(Math.round(a.duration))); done(true); } else done(false);
    };
    a.onerror = () => done(false);
    setTimeout(() => { if (a.src) done(false); }, 20000);
    a.src = src;
  };

  const sec = parseDuration(duration);
  return (
    <div className="space-y-4">
      {track && <input type="hidden" name="id" value={track.id} />}
      <input type="hidden" name="clipId" value={clipId} />
      {clips.length > 0 && !track && (
        <label className="block">
          <span className="label">Reprendre une prédication audio du site (facultatif)</span>
          <select className="input" value={clipId} onChange={(e) => {
            const c = clips.find((x) => x.id === e.target.value);
            setClipId(c?.id ?? "");
            if (c) { setTitle(c.title); setUrl(c.audioUrl); detect(c.audioUrl); }
          }}>
            <option value="">—</option>
            {clips.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
      )}
      <label className="block">
        <span className="label">Titre *</span>
        <input className="input" name="title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">Orateur ou interprète</span>
          <input className="input" name="artist" defaultValue={track?.artist ?? ""} maxLength={120} placeholder="Pst Jacques Amessan" />
        </label>
        <label className="block">
          <span className="label">Type</span>
          <select className="input" name="kind" defaultValue={track?.kind ?? "predication"}>
            {Object.entries(RADIO_KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_1.4fr_6rem]">
        <label className="block">
          <span className="label">Thème</span>
          <select className="input" name="theme" defaultValue={track?.theme ?? ""}>
            <option value="">—</option>
            {RADIO_THEMES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="label">Série (facultatif)</span>
          <input className="input" name="series" defaultValue={track?.series ?? ""} maxLength={120} placeholder="La foi qui déplace les montagnes" />
        </label>
        <label className="block">
          <span className="label">Épisode</span>
          <input className="input" name="part" type="number" min={1} max={999} defaultValue={track?.part ?? ""} />
        </label>
      </div>
      <label className="block">
        <span className="label">Présentation aux auditeurs (facultatif)</span>
        <textarea className="input" name="summary" rows={2} maxLength={600} defaultValue={track?.summary ?? ""} />
      </label>
      <label className="block">
        <span className="label">Fichier audio (lien https) *</span>
        <input className="input" name="audioUrl" type="url" value={url} required placeholder="https://…/predication.mp3"
          onChange={(e) => setUrl(e.target.value.trim())} onBlur={() => detect(url)} />
        <span className="mt-1 block text-xs text-slate-500">
          Lien direct vers un fichier MP3 ou M4A hébergé en ligne (archive.org, hébergeur de la MSA…). Pas de lien YouTube ni de page web.
        </span>
      </label>
      <label className="block max-w-xs">
        <span className="label">Durée *</span>
        <input className="input" name="duration" value={duration} onChange={(e) => setDuration(e.target.value)} required placeholder="1:05:30" />
        <span className={`mt-1 block text-xs ${probe === "fail" ? "text-red-700" : "text-slate-500"}`}>
          {probe === "loading" ? "Lecture du fichier…" : probe === "ok" ? "Durée lue dans le fichier." :
            probe === "fail" ? "Fichier illisible par le navigateur : vérifiez le lien (il doit ouvrir directement l'audio), ou saisissez la durée." :
            sec ? `${sec} secondes` : "Remplie automatiquement à partir du fichier."}
        </span>
      </label>
    </div>
  );
}
