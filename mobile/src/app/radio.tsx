import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import { useAudio } from "@/lib/audio";
import type { RadioState } from "@/lib/types";
import { C, R, S } from "@/lib/theme";
import { Button, Card, ErrorView, Loading, Screen, s as ui } from "@/components/ui";

const KINDS: Record<string, string> = { predication: "Prédication", louange: "Louange", enseignement: "Enseignement", priere: "Prière", temoignage: "Témoignage", annonce: "Annonce" };
const hm = (ms: number) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const dur = (s: number) => { if (s < 60) return `${s} s`; const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`; };

/** Webradio MSA : ce qui passe à l'antenne et la suite ; l'écoute continue téléphone verrouillé. */
export default function RadioScreen() {
  const q = useQuery({ queryKey: ["radio"], queryFn: () => api<RadioState>("/radio"), refetchInterval: 30_000 });
  const a = useAudio();
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  // Piste terminée : on recharge la grille sans attendre.
  const endsAt = q.data?.now?.endsAt ?? 0;
  const skew = q.data ? q.data.serverTime - q.dataUpdatedAt : 0;
  const { refetch } = q;
  useEffect(() => { if (endsAt && now + skew > endsAt + 1500) void refetch(); }, [now, endsAt, skew, refetch]);
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const r = q.data;
  const cur = r.now;
  const listening = !!a.track?.live && a.playing;
  const progress = cur ? Math.min(1, Math.max(0, (now + skew - cur.startsAt) / (cur.endsAt - cur.startsAt))) : 0;
  const listen = async () => { setError(null); if (a.track?.live && a.playing) a.toggle(); else setError(await a.playRadio()); };

  return (
    <Screen onRefresh={() => q.refetch()} padded={false}>
      <View style={st.hero}>
        <Text style={[st.badge, { backgroundColor: r.onAir ? C.danger : "rgba(255,255,255,0.2)" }]}>{r.onAir ? "● À L'ANTENNE" : "HORS ANTENNE"}</Text>
        <Text style={st.name}>{r.name}</Text>
        {r.tagline ? <Text style={st.tagline}>{r.tagline}</Text> : null}
        {cur ? (
          <View style={st.now}>
            <Text style={st.kind}>{[KINDS[cur.kind] ?? "En ce moment", cur.theme].filter(Boolean).join(" · ").toUpperCase()}</Text>
            <Text style={st.title}>{cur.title}</Text>
            {cur.artist ? <Text style={st.artist}>{cur.artist}</Text> : null}
            {cur.series ? <Text style={[st.artist, { fontSize: 13 }]}>Série « {cur.series} »{cur.part ? ` · épisode ${cur.part}` : ""}</Text> : null}
            {cur.summary ? <Text style={[st.artist, { marginTop: S.sm, lineHeight: 20 }]}>{cur.summary}</Text> : null}
            <View style={st.bar}><View style={[st.fill, { width: `${progress * 100}%` }]} /></View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={st.time}>{hm(cur.startsAt)}</Text><Text style={st.time}>{hm(cur.endsAt)}</Text>
            </View>
            <Button title={listening ? "Pause" : "Écouter en direct"} icon={listening ? "pause" : "play"} onPress={listen} style={{ marginTop: S.lg }} />
            <Text style={[st.time, { textAlign: "center", marginTop: S.sm }]}>L&apos;écoute continue téléphone verrouillé.</Text>
          </View>
        ) : (
          <Text style={[st.tagline, { marginTop: S.lg }]}>La radio n&apos;est pas à l&apos;antenne pour le moment. Revenez bientôt.</Text>
        )}
        {error ? <Text style={{ color: "#FFB4B4", marginTop: S.md }}>{error}</Text> : null}
      </View>
      {r.next.length > 0 && (
        <View style={{ padding: S.lg }}>
          <Text style={ui.h2}>À suivre</Text>
          <Card style={{ marginTop: S.md, paddingVertical: 4 }}>
            {r.next.map((n, i) => (
              <View key={`${n.id}-${i}`} style={[st.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line }]}>
                <Text style={st.at}>{hm(n.startsAt)}</Text>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontWeight: "700", color: C.deep }}>{n.title}</Text>
                  <Text numberOfLines={1} style={ui.small}>{[KINDS[n.kind], n.series && `${n.series}${n.part ? ` (${n.part})` : ""}`, n.artist, dur(n.duration)].filter(Boolean).join(" · ")}</Text>
                </View>
                <Ionicons name={n.kind === "louange" ? "musical-notes-outline" : "mic-outline"} size={18} color={C.muted} />
              </View>
            ))}
          </Card>
        </View>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.deep, padding: S.lg, paddingTop: S.xl, paddingBottom: S.xl },
  badge: { alignSelf: "flex-start", color: C.white, fontWeight: "800", fontSize: 11, paddingHorizontal: 10, paddingVertical: 4, borderRadius: R.pill, overflow: "hidden" },
  name: { color: C.white, fontSize: 28, fontWeight: "800", marginTop: S.sm },
  tagline: { color: "#C8D3EC", fontSize: 15, marginTop: 4, lineHeight: 21 },
  now: { marginTop: S.lg, backgroundColor: "rgba(255,255,255,0.08)", borderRadius: R.lg, padding: S.lg, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  kind: { color: C.gold, fontWeight: "800", fontSize: 11, letterSpacing: 0.5 },
  title: { color: C.white, fontSize: 20, fontWeight: "800", marginTop: 4 },
  artist: { color: "#C8D3EC", marginTop: 2 },
  bar: { height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.2)", marginTop: S.md, overflow: "hidden" },
  fill: { height: 5, backgroundColor: C.gold },
  time: { color: "#C8D3EC", fontSize: 12, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: S.md, paddingVertical: 10 },
  at: { width: 44, fontWeight: "700", color: C.blue, fontVariant: ["tabular-nums"] },
});
