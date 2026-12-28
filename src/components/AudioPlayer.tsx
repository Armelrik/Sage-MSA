"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Pause, Play, Radio, RotateCcw, RotateCw, X } from "lucide-react";

export type AudioTrack = { id: string; slug: string; title: string; artist: string; cover: string; src: string; live?: boolean };

/** Réponse de /api/v1/radio (champs utilisés par le lecteur). */
type RadioState = {
  name: string; onAir: boolean; serverTime: number;
  now: { id: string; title: string; artist: string; src: string; offset: number; endsAt: number } | null;
  next: { id: string; title: string; artist: string; src: string }[];
};
const RADIO_COVER = "/brand/icon-512.png";

type Ctx = { track: AudioTrack | null; playing: boolean; play: (t: AudioTrack) => void; toggle: () => void; playRadio: () => Promise<boolean>; radioError: string | null };
const AudioCtx = createContext<Ctx>({ track: null, playing: false, play: () => {}, toggle: () => {}, playRadio: async () => false, radioError: null });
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
  const [radioError, setRadioError] = useState<string | null>(null);
  const live = useRef<{ id: string; endsAt: number; skew: number } | null>(null);

  // Reprise après rechargement : dernière piste écoutée (sans lecture automatique).
  useEffect(() => {
    try { const t = JSON.parse(localStorage.getItem("audio.track") ?? "null"); if (t?.src) setTrack(t); } catch { /* rien */ }
  }, []);

  const seek = useCallback((delta: number) => { const a = ref.current; if (a) a.currentTime = Math.max(0, Math.min(a.duration || Infinity, a.currentTime + delta)); }, []);

  /**
   * Webradio : rejoint l'antenne là où elle en est (même piste, même seconde
   * pour tous). Appelé au démarrage, à la fin de chaque piste et à la reprise.
   */
  const playRadio = useCallback(async (after?: string) => {
    const a = ref.current;
    if (!a) return false;
    try {
      const t0 = Date.now();
      const r = await fetch("/api/v1/radio", { cache: "no-store" }).then((x) => x.json()) as RadioState;
      const skew = r.serverTime - (t0 + Date.now()) / 2;
      if (!r.onAir || !r.now) { setRadioError("La radio n'est pas à l'antenne pour le moment."); a.pause(); return false; }
      // Fichier plus court que prévu : on enchaîne sur la piste suivante.
      const now = after && r.now.id === after && r.next[0] ? { ...r.next[0], offset: 0, endsAt: Date.now() + skew + 3600e3 } : r.now;
      const elapsed = now === r.now ? (Date.now() - t0) / 1000 : 0;
      live.current = { id: now.id, endsAt: now.endsAt, skew };
      const t: AudioTrack = { id: `radio:${now.id}`, slug: "", title: now.title, artist: now.artist ? `${r.name} · ${now.artist}` : r.name, cover: RADIO_COVER, src: now.src, live: true };
      setTrack(t); setRadioError(null);
      localStorage.setItem("audio.track", JSON.stringify(t));
      a.src = now.src;
      a.playbackRate = 1;
      const start = now.offset + elapsed;
      if (start > 1) {
        // La position n'est applicable qu'une fois les métadonnées chargées.
        a.addEventListener("loadedmetadata", () => { a.currentTime = Math.min(start, (a.duration || Infinity) - 1); }, { once: true });
      }
      await a.play();
      return true;
    } catch {
      setRadioError("Impossible de joindre la radio. Vérifiez votre connexion.");
      return false;
    }
  }, []);

  const play = useCallback((t: AudioTrack) => {
    const a = ref.current;
    if (!a) return;
    live.current = null;
    if (track?.src === t.src) { void a.play(); return; }
    setTrack(t);
    localStorage.setItem("audio.track", JSON.stringify(t));
    a.src = t.src;
    const saved = Number(localStorage.getItem(posKey(t.src)) ?? 0);
    a.currentTime = saved > 5 ? saved - 3 : 0;
    a.playbackRate = rate;
    void a.play();
  }, [track, rate]);

  const toggle = useCallback(() => { const a = ref.current; if (!a || !track) return; if (track.live) { if (a.paused) void playRadio(); else a.pause(); return; } if (a.paused) { if (!a.src) { a.src = track.src; a.currentTime = Number(localStorage.getItem(posKey(track.src)) ?? 0); } void a.play(); } else a.pause(); }, [track, playRadio]);

  useEffect(() => {
    if (!track || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: track.artist, album: "Sage MSA", artwork: [{ src: track.cover, sizes: "512x512" }] });
    if (track.live) {
      navigator.mediaSession.setActionHandler("play", () => void playRadio());
      navigator.mediaSession.setActionHandler("pause", () => ref.current?.pause());
      for (const k of ["seekbackward", "seekforward", "seekto"] as const) navigator.mediaSession.setActionHandler(k, null);
      return;
    }
    navigator.mediaSession.setActionHandler("play", () => void ref.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => ref.current?.pause());
    navigator.mediaSession.setActionHandler("seekbackward", () => seek(-15));
    navigator.mediaSession.setActionHandler("seekforward", () => seek(30));
    navigator.mediaSession.setActionHandler("seekto", (d) => { if (ref.current && d.seekTime != null) ref.current.currentTime = d.seekTime; });
  }, [track, seek, playRadio]);

  const close = () => { ref.current?.pause(); live.current = null; setTrack(null); localStorage.removeItem("audio.track"); };
  const cycleRate = () => { const r = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; setRate(r); if (ref.current) ref.current.playbackRate = r; };

  return (
    <AudioCtx.Provider value={{ track, playing, play, toggle, playRadio: () => playRadio(), radioError }}>
      {children}
      <audio ref={ref} preload="none"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); if (track?.live) { void playRadio(live.current?.id); return; } if (track) localStorage.removeItem(posKey(track.src)); }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime; setTime(t);
          // Piste plus longue que la grille : on suit l'antenne.
          if (live.current) { if (Date.now() + live.current.skew > live.current.endsAt + 2000) void playRadio(live.current.id); return; }
          if (track && Math.floor(t) % 5 === 0) localStorage.setItem(posKey(track.src), String(Math.floor(t)));
        }} />
      {track && (
        <div className="fixed inset-x-0 bottom-16 z-40 border-t border-white/10 bg-msa-deep/95 text-white shadow-2xl backdrop-blur lg:bottom-0" role="region" aria-label="Lecteur audio">
          <div className="container-page flex items-center gap-3 py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={track.cover} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <Link href={track.live ? "/radio" : `/extraits/${track.slug}`} className="block truncate text-sm font-semibold hover:underline">{track.title}</Link>
              {track.live ? (
                <div className="flex items-center gap-2 text-[11px] text-white/70">
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-1.5 py-px font-bold text-white"><Radio className="h-3 w-3" /> DIRECT</span>
                  <span className="truncate">{track.artist}</span>
                </div>
              ) : (
              <div className="flex items-center gap-2 text-[11px] text-white/70">
                <span>{fmt(time)}</span>
                <input type="range" min={0} max={duration || 0} step={1} value={Math.min(time, duration || 0)} aria-label="Position"
                  onChange={(e) => { if (ref.current) ref.current.currentTime = Number(e.target.value); }} className="h-1 flex-1 accent-msa-gold" />
                <span>{fmt(duration)}</span>
              </div>
              )}
            </div>
            {!track.live && <button onClick={() => seek(-15)} aria-label="Reculer de 15 secondes" className="hidden rounded-full p-2 hover:bg-white/10 sm:block"><RotateCcw className="h-5 w-5" /></button>}
            <button onClick={toggle} aria-label={playing ? "Pause" : "Lecture"} className="rounded-full bg-msa-gold p-2.5 text-msa-deep">{playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
            {!track.live && <><button onClick={() => seek(30)} aria-label="Avancer de 30 secondes" className="hidden rounded-full p-2 hover:bg-white/10 sm:block"><RotateCw className="h-5 w-5" /></button>
            <button onClick={cycleRate} aria-label="Vitesse de lecture" className="w-12 rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-white/30">{rate}×</button></>}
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
