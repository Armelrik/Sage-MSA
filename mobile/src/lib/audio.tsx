import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { router, useSegments } from "expo-router";
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "./api";
import { getItem, setItem } from "./storage";
import type { RadioState } from "./types";
import { C, R, S } from "./theme";

// Prédications audio : la lecture continue écran verrouillé et en arrière-plan,
// avec les commandes sur l'écran de verrouillage (iOS et Android).

export type AudioTrack = { id: string; slug: string; title: string; artist: string; cover: string | null; src: string; live?: boolean };

type Ctx = {
  track: AudioTrack | null; playing: boolean; currentTime: number; duration: number; rate: number;
  play: (t: AudioTrack) => void; toggle: () => void; playRadio: () => Promise<string | null>; seekBy: (s: number) => void; cycleRate: () => void; close: () => void;
};
const AudioCtx = createContext<Ctx | null>(null);
export const useAudio = () => useContext(AudioCtx)!;

const TRACK = "sage-msa.audio.track";
const POS = "sage-msa.audio.pos"; // { [src]: secondes } — 20 dernières pistes
const RATES = [1, 1.25, 1.5, 2, 0.75];

async function savedPositions(): Promise<Record<string, number>> {
  try { return JSON.parse((await getItem(POS)) ?? "{}"); } catch { return {}; }
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const player = useAudioPlayer(null, { updateInterval: 1000 });
  const status = useAudioPlayerStatus(player);
  const [track, setTrack] = useState<AudioTrack | null>(null);
  const [rate, setRate] = useState(1);
  const lastSaved = useRef(0);
  // Webradio : piste à l'antenne, fin prévue (heure serveur) et écart d'horloge.
  const live = useRef<{ id: string; endsAt: number; skew: number } | null>(null);
  const pendingSeek = useRef<number | null>(null);
  const syncing = useRef(false);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" }).catch(() => {});
    getItem(TRACK).then((v) => { if (v) { try { setTrack(JSON.parse(v)); } catch { /* rien */ } } });
  }, []);

  // Position mémorisée toutes les 10 s pour reprendre plus tard (pas pour la radio).
  useEffect(() => {
    if (!track || track.live || !status.isLoaded) return;
    const t = Math.floor(status.currentTime);
    if (Math.abs(t - lastSaved.current) < 10 && !status.didJustFinish) return;
    lastSaved.current = t;
    savedPositions().then((p) => {
      if (status.didJustFinish) delete p[track.src]; else p[track.src] = t;
      const entries = Object.entries(p).slice(-20);
      return setItem(POS, JSON.stringify(Object.fromEntries(entries)));
    }).catch(() => {});
  }, [track, status.currentTime, status.isLoaded, status.didJustFinish]);

  const load = useCallback(async (t: AudioTrack, autoplay: boolean) => {
    player.replace({ uri: t.src });
    const pos = (await savedPositions())[t.src] ?? 0;
    if (pos > 5) await player.seekTo(pos - 3).catch(() => {});
    player.setPlaybackRate(rate);
    if (Platform.OS !== "web") {
      player.setActiveForLockScreen(true, { title: t.title, artist: t.artist, albumTitle: "Sage MSA", artworkUrl: t.cover ?? undefined },
        { showSeekBackward: true, showSeekForward: true });
    }
    if (autoplay) player.play();
  }, [player, rate]);

  /**
   * Rejoint la radio là où elle en est : même piste, même seconde pour tous.
   * Renvoie un message d'erreur, ou null. « after » : piste qui vient de finir.
   */
  const playRadio = useCallback(async (after?: string): Promise<string | null> => {
    if (syncing.current) return null;
    syncing.current = true;
    try {
      const t0 = Date.now();
      const r = await api<RadioState>("/radio");
      const skew = r.serverTime - (t0 + Date.now()) / 2;
      if (!r.onAir || !r.now) { player.pause(); return "La radio n'est pas à l'antenne pour le moment."; }
      const following = after && r.now.id === after && r.next[0];
      const cur = following ? { ...r.next[0], offset: 0, endsAt: Date.now() + skew + 3600e3 } : r.now;
      live.current = { id: cur.id, endsAt: cur.endsAt, skew };
      const t: AudioTrack = { id: `radio:${cur.id}`, slug: "", title: cur.title, artist: cur.artist ? `${r.name} · ${cur.artist}` : r.name, cover: null, src: cur.src, live: true };
      setTrack(t);
      setItem(TRACK, JSON.stringify(t)).catch(() => {});
      player.replace({ uri: cur.src });
      player.setPlaybackRate(1);
      pendingSeek.current = cur.offset + (following ? 0 : (Date.now() - t0) / 1000);
      if (Platform.OS !== "web") {
        player.setActiveForLockScreen(true, { title: t.title, artist: t.artist, albumTitle: r.name }, { showSeekBackward: false, showSeekForward: false });
      }
      player.play();
      return null;
    } catch (e) {
      return (e as Error).message || "Impossible de joindre la radio.";
    } finally {
      syncing.current = false;
    }
  }, [player]);

  // Radio : position appliquée une fois le fichier chargé ; enchaînement en fin de piste.
  useEffect(() => {
    if (!track?.live || !status.isLoaded) return;
    if (pendingSeek.current != null && status.duration > 0) {
      const p = pendingSeek.current; pendingSeek.current = null;
      if (p > 1) void player.seekTo(Math.min(p, status.duration - 1)).catch(() => {});
      return;
    }
    const l = live.current;
    if (status.didJustFinish || (l && status.playing && Date.now() + l.skew > l.endsAt + 2000)) void playRadio(l?.id);
  }, [track, status.isLoaded, status.duration, status.didJustFinish, status.playing, status.currentTime, player, playRadio]);

  const play = useCallback((t: AudioTrack) => {
    live.current = null;
    if (track?.src === t.src && status.isLoaded) { player.play(); return; }
    setTrack(t);
    setItem(TRACK, JSON.stringify(t)).catch(() => {});
    void load(t, true);
  }, [track, status.isLoaded, player, load]);

  const toggle = useCallback(() => {
    if (!track) return;
    if (track.live) { if (status.playing) player.pause(); else void playRadio(); return; }
    if (status.playing) player.pause();
    else if (!status.isLoaded) void load(track, true);
    else player.play();
  }, [track, status.playing, status.isLoaded, player, load, playRadio]);

  const seekBy = useCallback((s: number) => {
    void player.seekTo(Math.max(0, Math.min(status.duration || Infinity, status.currentTime + s)));
  }, [player, status.currentTime, status.duration]);

  const cycleRate = useCallback(() => {
    const r = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    setRate(r);
    player.setPlaybackRate(r);
  }, [rate, player]);

  const close = useCallback(() => {
    player.pause();
    if (Platform.OS !== "web") player.clearLockScreenControls();
    live.current = null;
    setTrack(null);
    setItem(TRACK, null).catch(() => {});
  }, [player]);

  const value = useMemo<Ctx>(() => ({
    track, playing: status.playing, currentTime: status.currentTime, duration: status.duration, rate, play, toggle, playRadio: () => playRadio(), seekBy, cycleRate, close,
  }), [track, status.playing, status.currentTime, status.duration, rate, play, toggle, playRadio, seekBy, cycleRate, close]);

  return <AudioCtx.Provider value={value}>{children}<MiniPlayer /></AudioCtx.Provider>;
}

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s <= 0) return "0:00";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(sec).padStart(2, "0")}`;
};

/** Mini-lecteur flottant, au-dessus de la barre d'onglets. */
function MiniPlayer() {
  const a = useContext(AudioCtx)!;
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  if (!a.track) return null;
  const inTabs = segments[0] === "(tabs)";
  const progress = a.duration ? Math.min(a.currentTime / a.duration, 1) : 0;
  if (a.track.live) {
    return (
      <View style={[st.wrap, { bottom: inTabs ? insets.bottom + 54 : insets.bottom + 8 }]} accessibilityLabel="Radio MSA en direct">
        <Pressable style={st.row} onPress={() => router.push("/radio")}>
          <View style={[st.cover, { alignItems: "center", justifyContent: "center", backgroundColor: C.danger }]}><Ionicons name="radio" size={22} color={C.white} /></View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={st.title}>{a.track.title}</Text>
            <Text numberOfLines={1} style={st.sub}><Text style={{ color: "#FF8A8A", fontWeight: "800" }}>● DIRECT</Text>  {a.track.artist}</Text>
          </View>
          <Pressable onPress={a.toggle} style={st.play} accessibilityLabel={a.playing ? "Pause" : "Reprendre le direct"}>
            <Ionicons name={a.playing ? "pause" : "play"} size={22} color={C.deep} />
          </Pressable>
          <Pressable onPress={a.close} hitSlop={8} accessibilityLabel="Fermer le lecteur"><Ionicons name="close" size={20} color="#C8D3EC" /></Pressable>
        </Pressable>
      </View>
    );
  }
  return (
    <View style={[st.wrap, { bottom: inTabs ? insets.bottom + 54 : insets.bottom + 8 }]} accessibilityLabel="Lecteur audio">
      <View style={[st.progress, { width: `${progress * 100}%` }]} />
      <Pressable style={st.row} onPress={() => router.push(`/video/${a.track!.slug}`)}>
        {a.track.cover ? <Image source={{ uri: a.track.cover }} style={st.cover} contentFit="cover" alt="" /> : <View style={st.cover} />}
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={st.title}>{a.track.title}</Text>
          <Text style={st.sub}>{fmt(a.currentTime)} / {fmt(a.duration)}</Text>
        </View>
        <Pressable onPress={() => a.seekBy(-15)} hitSlop={8} accessibilityLabel="Reculer de 15 secondes"><Ionicons name="play-back" size={20} color={C.white} /></Pressable>
        <Pressable onPress={a.toggle} style={st.play} accessibilityLabel={a.playing ? "Pause" : "Lecture"}>
          <Ionicons name={a.playing ? "pause" : "play"} size={22} color={C.deep} />
        </Pressable>
        <Pressable onPress={() => a.seekBy(30)} hitSlop={8} accessibilityLabel="Avancer de 30 secondes"><Ionicons name="play-forward" size={20} color={C.white} /></Pressable>
        <Pressable onPress={a.cycleRate} style={st.rate} accessibilityLabel="Vitesse de lecture"><Text style={st.rateText}>{a.rate}×</Text></Pressable>
        <Pressable onPress={a.close} hitSlop={8} accessibilityLabel="Fermer le lecteur"><Ionicons name="close" size={20} color="#C8D3EC" /></Pressable>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: "absolute", left: S.sm, right: S.sm, backgroundColor: C.deep, borderRadius: R.lg, overflow: "hidden", elevation: 8,
    shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  progress: { position: "absolute", top: 0, left: 0, height: 2, backgroundColor: C.gold },
  row: { flexDirection: "row", alignItems: "center", gap: S.sm, padding: S.sm },
  cover: { width: 40, height: 40, borderRadius: R.sm, backgroundColor: C.blue },
  title: { color: C.white, fontWeight: "700", fontSize: 13 },
  sub: { color: "#C8D3EC", fontSize: 11, marginTop: 2 },
  play: { backgroundColor: C.gold, borderRadius: R.pill, padding: 7 },
  rate: { borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", borderRadius: R.pill, paddingHorizontal: 6, paddingVertical: 2 },
  rateText: { color: C.white, fontSize: 11, fontWeight: "700" },
});
