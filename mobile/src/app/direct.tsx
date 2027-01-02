import { Linking, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Live } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/format";
import { C, S } from "@/lib/theme";
import { Button, Card, ErrorView, Loading, Screen, Section, s as ui } from "@/components/ui";
import { VideoPlayer } from "@/components/VideoPlayer";

/** Culte en direct : lecteur intégré quand un direct est en cours, sinon derniers directs. */
export default function LiveScreen() {
  const q = useQuery({ queryKey: ["live"], queryFn: () => api<{ live: Live | null; past: Live[] }>("/live?past=1"), refetchInterval: 60_000 });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const { live, past } = q.data;
  return (
    <Screen onRefresh={() => q.refetch()}>
      {live ? (
        <View style={{ marginBottom: S.lg }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: S.sm }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.danger }} />
            <Text style={{ color: C.danger, fontWeight: "800", letterSpacing: 1 }}>EN DIRECT depuis {formatTime(live.startedAt)}</Text>
          </View>
          <Text style={[ui.h2, { marginBottom: S.md }]}>{live.title}</Text>
          <VideoPlayer embedUrl={live.embedUrl} watchUrl={live.url} facebook={live.platform === "facebook"} />
          {live.event && <Button title={live.event.name} variant="ghost" icon="calendar-outline" onPress={() => router.push(`/programme/${live.event!.slug}`)} style={{ marginTop: S.sm }} />}
        </View>
      ) : (
        <Card style={{ backgroundColor: C.deep, marginBottom: S.lg }}>
          <Text style={{ color: C.gold, fontWeight: "700", fontSize: 12, letterSpacing: 1 }}>CULTE EN DIRECT</Text>
          <Text style={{ color: C.white, fontSize: 18, fontWeight: "800", marginTop: 4 }}>Pas de direct en ce moment</Text>
          <Text style={{ color: "#C8D3EC", marginTop: 6, lineHeight: 20 }}>Vous recevrez une notification dès que le culte commence. En attendant, écoutez la Radio MSA.</Text>
          <Button title="Écouter la radio" variant="gold" icon="radio-outline" onPress={() => router.push("/radio")} style={{ marginTop: S.md }} />
        </Card>
      )}
      {past.length > 0 && (
        <Section title="Directs précédents">
          {past.map((l) => (
            <Card key={l.id} onPress={() => Linking.openURL(l.url)} label={l.title}>
              <Text style={[ui.h2, { fontSize: 15 }]}>{l.title}</Text>
              <Text style={ui.small}>{formatDate(l.startedAt, { weekday: "long", day: "numeric", month: "long" })} · {formatTime(l.startedAt)}</Text>
            </Card>
          ))}
        </Section>
      )}
    </Screen>
  );
}
