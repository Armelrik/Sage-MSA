"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Pause, Play, RotateCcw, RotateCw, X } from "lucide-react";

export type AudioTrack = { id: string; slug: string; title: string; artist: string; cover: string; src: string; live?: boolean };

type Ctx = { track: AudioTrack | null; playing: boolean; play: (t: AudioTrack) => void; toggle: () => void };
const AudioCtx = createContext<Ctx>({ track: null, playing: false, play: () => {}, toggle: () => {} });
export const useAudio = () => useContext(AudioCtx);

const RATES = [1, 1.25, 1.5, 2, 0.75];
const posKey = (src: string) => `audio.pos.${src}`;
const fmt = (s: number) => {
  if (!Number.isFinite(s)) return "--:--";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(sec).padStart(2, "0")}`;
};

/**
 * Lecteur audio des prédications, présent sur toutes les pages : la lecture
 * continue pendant la navigation et écran verrouillé (commandes Media Session).
 */
export function AudioProvider({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [track, setTrack] = useState<AudioTrack | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);

  // Reprise après rechargement : dernière piste écoutée (sans lecture automatique).
  useEffect(() => {
    try { const t = JSON.parse(localStorage.getItem("audio.track") ?? "null"); if (t?.src) setTrack(t); } catch { /* rien */ }
  }, []);

  const seek = useCallback((delta: number) => { const a = ref.current; if (a && Number.isFinite(a.duration)) a.currentTime = Math.max(0, Math.min(a.duration || Infinity, a.currentTime + delta)); }, []);

  const play = useCallback((t: AudioTrack) => {
    const a = ref.current;
    if (!a) return;
    if (track?.src === t.src) { void a.play().catch(() => setPlaying(false)); return; }
    setTrack(t);
    localStorage.setItem("audio.track", JSON.stringify(t));
    a.src = t.src;
    const saved = Number(localStorage.getItem(posKey(t.src)) ?? 0);
    if (!t.live) a.currentTime = saved > 5 ? saved - 3 : 0;
    setTime(0); setDuration(0);
    a.playbackRate = t.live ? 1 : rate;
    void a.play().catch(() => setPlaying(false));
  }, [track, rate]);

  const toggle = useCallback(() => { const a = ref.current; if (!a || !track) return; if (a.paused) { if (!a.src) { a.src = track.src; if (!track.live) a.currentTime = Number(localStorage.getItem(posKey(track.src)) ?? 0); } void a.play().catch(() => setPlaying(false)); } else a.pause(); }, [track]);

  useEffect(() => {
    if (!track || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: track.artist, album: "Sage MSA", artwork: [{ src: track.cover, sizes: "512x512" }] });
    navigator.mediaSession.setActionHandler("play", () => void ref.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => ref.current?.pause());
    navigator.mediaSession.setActionHandler("seekbackward", track.live ? null : () => seek(-15));
    navigator.mediaSession.setActionHandler("seekforward", track.live ? null : () => seek(30));
    navigator.mediaSession.setActionHandler("seekto", track.live ? null : (d) => { if (ref.current && d.seekTime != null) ref.current.currentTime = d.seekTime; });
  }, [track, seek]);

  const close = () => { ref.current?.pause(); setTrack(null); localStorage.removeItem("audio.track"); };
  const cycleRate = () => { const r = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; setRate(r); if (ref.current) ref.current.playbackRate = r; };

  return (
    <AudioCtx.Provider value={{ track, playing, play, toggle }}>
      {children}
      <audio ref={ref} preload="none" onError={() => setPlaying(false)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); if (track) localStorage.removeItem(posKey(track.src)); }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime; setTime(t);
          if (track && !track.live && Math.floor(t) % 5 === 0) localStorage.setItem(posKey(track.src), String(Math.floor(t)));
        }} />
      {track && (
        <div className="fixed inset-x-0 bottom-16 z-40 border-t border-white/10 bg-msa-deep/95 text-white shadow-2xl backdrop-blur lg:bottom-0" role="region" aria-label="Lecteur audio">
          <div className="container-page flex items-center gap-3 py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={track.cover} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <Link href={track.live ? "/radio" : `/extraits/${track.slug}`} className="block truncate text-sm font-semibold hover:underline">{track.title}</Link>
              <div className="flex items-center gap-2 text-[11px] text-white/70">
                {track.live ? <span>● Radio en direct</span> : <><span>{fmt(time)}</span>
                <input type="range" min={0} max={duration || 0} step={1} value={Math.min(time, duration || 0)} aria-label="Position"
                  onChange={(e) => { if (ref.current) ref.current.currentTime = Number(e.target.value); }} className="h-1 flex-1 accent-msa-gold" />
                <span>{fmt(duration)}</span></>}
              </div>
            </div>
            {!track.live && <button onClick={() => seek(-15)} aria-label="Reculer de 15 secondes" className="hidden rounded-full p-2 hover:bg-white/10 sm:block"><RotateCcw className="h-5 w-5" /></button>}
            <button onClick={toggle} aria-label={playing ? "Pause" : "Lecture"} className="rounded-full bg-msa-gold p-2.5 text-msa-deep">{playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
            {!track.live && <button onClick={() => seek(30)} aria-label="Avancer de 30 secondes" className="hidden rounded-full p-2 hover:bg-white/10 sm:block"><RotateCw className="h-5 w-5" /></button>}
            {!track.live && <button onClick={cycleRate} aria-label="Vitesse de lecture" className="w-12 rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-white/30">{rate}×</button>}
            <button onClick={close} aria-label="Fermer le lecteur" className="rounded-full p-2 hover:bg-white/10"><X className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </AudioCtx.Provider>
  );
}

/** Bouton « Écouter » d'une prédication. */
export function ListenButton({ track, className = "btn btn-gold" }: { track: AudioTrack; className?: string }) {
  const { track: current, playing, play, toggle } = useAudio();
  const active = current?.src === track.src;
  return (
    <button className={className} onClick={() => (active ? toggle() : play(track))}>
      {active && playing ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> {active ? "Reprendre" : "Écouter"}</>}
    </button>
  );
}
