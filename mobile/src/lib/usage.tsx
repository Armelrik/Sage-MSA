import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Modal, StyleSheet, Text, View } from "react-native";
import { usePathname } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { loadDraft, saveDraft } from "./storage";
import { C, R, S } from "./theme";
import { Button } from "@/components/ui";

// Maîtrise du temps d'utilisation. Tout est mesuré et gardé sur le téléphone :
// rien n'est envoyé au serveur.

export type UsageSettings = { dailyLimit: number; breakEvery: number; bedtime: string | null };
export type UsageDay = { total: number; sections: Record<string, number> };
type Data = { settings: UsageSettings; days: Record<string, UsageDay>; snoozeUntil?: number; bedtimeShown?: string; restDay?: string };

export const SECTIONS: Record<string, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  bible: { label: "Bible", color: "#14708F", icon: "book-outline" },
  meditation: { label: "Méditation", color: "#7043B5", icon: "leaf-outline" },
  sophos: { label: "Bibliothèque Sophos", color: "#2a1f5c", icon: "library-outline" },
  temoignages: { label: "Témoignages", color: "#5B2FA8", icon: "chatbubbles-outline" },
  videos: { label: "Vidéos", color: "#2454B5", icon: "play-circle-outline" },
  accueil: { label: "Accueil et actualités", color: "#D9A52C", icon: "home-outline" },
  autres: { label: "Autres", color: "#9AA3B5", icon: "ellipsis-horizontal" },
};
/** Rubriques qui nourrissent la vie spirituelle (mises en avant dans le bilan). */
export const NOURISHING = ["bible", "meditation", "sophos"];

const DEFAULTS: UsageSettings = { dailyLimit: 0, breakEvery: 0, bedtime: null };
const FILE = "usage";
const TICK = 10_000;
const NEW_SESSION_AFTER = 5 * 60_000;

function sectionOf(path: string): string {
  const p = path.split("/")[1] ?? "";
  if (p === "" || ["news", "article", "programmes", "programme", "bdm", "recherche", "notifications"].includes(p)) return "accueil";
  if (p === "temoignages" || p === "temoignage" || p === "partager") return "temoignages";
  if (p === "videos" || p === "video") return "videos";
  if (p === "sophos" || p === "livre") return "sophos";
  if (p === "bible" || p === "meditation") return p;
  return "autres";
}

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const nightKey = (d = new Date()) => dayKey(d.getHours() < 5 ? new Date(d.getTime() - 6 * 3600_000) : d);

export function formatMinutes(seconds: number) {
  const m = Math.floor(seconds / 60);
  if (m < 1) return seconds > 0 ? "< 1 min" : "0 min";
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

function lateNow(bedtime: string | null, d = new Date()) {
  if (!bedtime) return false;
  const [h, m] = bedtime.split(":").map(Number);
  const mins = d.getHours() * 60 + d.getMinutes();
  const bed = h * 60 + m;
  // Coucher entre 20 h et minuit : « tard » jusqu'à 5 h ; coucher à minuit : de 0 h à 5 h.
  return bed === 0 ? mins < 300 : mins >= bed || mins < 300;
}

type Alert = "limit" | "break" | "bedtime" | null;
type Ctx = {
  ready: boolean; settings: UsageSettings; days: Record<string, UsageDay>; today: UsageDay;
  setSettings: (s: Partial<UsageSettings>) => void; reset: () => void;
};
const UsageCtx = createContext<Ctx | null>(null);

export function UsageProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [data, setData] = useState<Data>({ settings: DEFAULTS, days: {} });
  const [ready, setReady] = useState(false);
  const [alert, setAlert] = useState<Alert>(null);
  const pathRef = useRef(path);
  const dataRef = useRef(data);
  const last = useRef<number | null>(null);
  const sessionStart = useRef(Date.now());
  const backgroundAt = useRef<number | null>(null);
  pathRef.current = path;
  dataRef.current = data;

  useEffect(() => {
    loadDraft<Data>(FILE).then((d) => { if (d) setData({ ...d, settings: { ...DEFAULTS, ...d.settings } }); setReady(true); });
  }, []);

  const persist = useCallback(() => { if (ready) saveDraft(FILE, dataRef.current); }, [ready]);

  const tick = useCallback(() => {
    const now = Date.now();
    const delta = last.current ? Math.min(now - last.current, TICK * 1.5) : 0;
    last.current = now;
    if (delta <= 0) return;
    const key = dayKey();
    const sec = sectionOf(pathRef.current);
    setData((d) => {
      const day = d.days[key] ?? { total: 0, sections: {} };
      const next: UsageDay = { total: day.total + delta / 1000, sections: { ...day.sections, [sec]: (day.sections[sec] ?? 0) + delta / 1000 } };
      const days = { ...d.days, [key]: next };
      const keys = Object.keys(days).sort();
      for (const k of keys.slice(0, Math.max(0, keys.length - 35))) delete days[k];
      return { ...d, days };
    });
  }, []);

  // Comptage pendant que l'application est au premier plan.
  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    let saver: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (backgroundAt.current && Date.now() - backgroundAt.current > NEW_SESSION_AFTER) sessionStart.current = Date.now();
      backgroundAt.current = null;
      last.current = Date.now();
      timer ??= setInterval(tick, TICK);
      saver ??= setInterval(persist, 60_000);
    };
    const stop = () => {
      tick();
      last.current = null;
      if (timer) clearInterval(timer);
      if (saver) clearInterval(saver);
      timer = saver = null;
      backgroundAt.current = Date.now();
      persist();
    };
    if (AppState.currentState === "active" || AppState.currentState == null) start();
    const sub = AppState.addEventListener("change", (s) => (s === "active" ? start() : stop()));
    return () => { sub.remove(); stop(); };
  }, [ready, tick, persist]);

  // Rappels : objectif quotidien, pause, heure du coucher.
  useEffect(() => {
    if (!ready || alert) return;
    const now = Date.now();
    const s = data.settings;
    if (data.restDay === dayKey()) return;
    if ((data.snoozeUntil ?? 0) > now) return;
    const today = data.days[dayKey()];
    if (s.dailyLimit > 0 && (today?.total ?? 0) >= s.dailyLimit * 60) setAlert("limit");
    else if (s.breakEvery > 0 && now - sessionStart.current >= s.breakEvery * 60_000) setAlert("break");
    else if (lateNow(s.bedtime) && data.bedtimeShown !== nightKey()) setAlert("bedtime");
  }, [data, ready, alert]);

  const update = (patch: Partial<Data>) => { setData((d) => ({ ...d, ...patch })); setTimeout(() => saveDraft(FILE, dataRef.current), 0); };
  const close = (patch: Partial<Data> = {}) => { setAlert(null); update(patch); };

  const value = useMemo<Ctx>(() => ({
    ready, settings: data.settings, days: data.days, today: data.days[dayKey()] ?? { total: 0, sections: {} },
    setSettings: (p) => { setData((d) => ({ ...d, settings: { ...d.settings, ...p }, snoozeUntil: undefined })); setTimeout(() => saveDraft(FILE, dataRef.current), 0); },
    reset: () => { setData((d) => ({ settings: d.settings, days: {} })); setTimeout(() => saveDraft(FILE, dataRef.current), 0); },
  }), [ready, data]);

  const todayTotal = value.today.total;
  const resting = data.restDay === dayKey();

  return (
    <UsageCtx.Provider value={value}>
      {children}
      <Modal visible={!!alert} transparent animationType="fade" onRequestClose={() => close({ snoozeUntil: Date.now() + 5 * 60_000 })}>
        <View style={st.backdrop}>
          <View style={st.card} accessibilityViewIsModal>
            {alert === "limit" && (
              <>
                <Ionicons name="hourglass-outline" size={40} color={C.gold} />
                <Text style={st.title}>Votre temps du jour est atteint</Text>
                <Text style={st.text}>Vous avez passé {formatMinutes(todayTotal)} sur Sage MSA aujourd&apos;hui (objectif : {data.settings.dailyLimit} min).</Text>
                <Text style={st.verse}>« Il y a un temps pour tout, un temps pour toute chose sous les cieux. » — Ecclésiaste 3:1</Text>
                <Button title="J'arrête pour aujourd'hui" icon="moon-outline" onPress={() => close({ restDay: dayKey() })} style={st.btn} />
                <Button title="Encore 5 minutes" variant="ghost" onPress={() => close({ snoozeUntil: Date.now() + 5 * 60_000 })} style={st.btn} />
              </>
            )}
            {alert === "break" && (
              <>
                <Ionicons name="cafe-outline" size={40} color={C.sky} />
                <Text style={st.title}>Prenez une pause</Text>
                <Text style={st.text}>Cela fait {data.settings.breakEvery} minutes que vous êtes sur l&apos;application. Levez les yeux, respirez, priez un instant.</Text>
                <Button title="Je fais une pause" onPress={() => { sessionStart.current = Date.now(); close(); }} style={st.btn} />
              </>
            )}
            {alert === "bedtime" && (
              <>
                <Ionicons name="moon-outline" size={40} color={C.violet} />
                <Text style={st.title}>Il se fait tard</Text>
                <Text style={st.text}>Vous aviez prévu de vous coucher à {data.settings.bedtime}.</Text>
                <Text style={st.verse}>« Je me couche et je m&apos;endors en paix, car toi seul, ô Éternel, tu me donnes la sécurité. » — Psaume 4:9</Text>
                <Button title="Bonne nuit" icon="moon-outline" onPress={() => close({ bedtimeShown: nightKey(), restDay: dayKey() })} style={st.btn} />
                <Button title="Encore un moment" variant="ghost" onPress={() => close({ bedtimeShown: nightKey() })} style={st.btn} />
              </>
            )}
          </View>
        </View>
      </Modal>
      {resting && !alert && (
        <View style={[StyleSheet.absoluteFill, st.rest]} accessibilityViewIsModal>
          <Ionicons name="moon" size={52} color={C.gold} />
          <Text style={[st.title, { color: C.white }]}>Temps de repos</Text>
          <Text style={[st.text, { color: "#C8D3EC" }]}>Vous avez choisi de vous arrêter pour aujourd&apos;hui. Vous pouvez fermer l&apos;application : à demain !</Text>
          <Text style={[st.verse, { color: "#E9D9A8" }]}>« Rachetez le temps. » — Éphésiens 5:16</Text>
          <Button title="Continuer quand même" variant="ghost" onPress={() => update({ restDay: undefined, snoozeUntil: Date.now() + 15 * 60_000 })} style={[st.btn, { marginTop: S.xl }]} />
        </View>
      )}
    </UsageCtx.Provider>
  );
}

export function useUsage() {
  const v = useContext(UsageCtx);
  if (!v) throw new Error("useUsage hors de UsageProvider");
  return v;
}

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(7,29,77,0.6)", alignItems: "center", justifyContent: "center", padding: S.xl },
  card: { backgroundColor: C.white, borderRadius: R.lg, padding: S.xl, alignItems: "center", width: "100%", maxWidth: 420, gap: S.sm },
  title: { fontSize: 21, fontWeight: "800", color: C.deep, textAlign: "center", marginTop: S.sm },
  text: { fontSize: 15, lineHeight: 22, color: C.ink, textAlign: "center" },
  verse: { fontFamily: "serif", fontStyle: "italic", fontSize: 15, lineHeight: 22, color: C.muted, textAlign: "center", marginVertical: S.sm },
  btn: { alignSelf: "stretch" },
  rest: { backgroundColor: C.deep, alignItems: "center", justifyContent: "center", padding: S.xl, gap: S.sm, zIndex: 100 },
});
