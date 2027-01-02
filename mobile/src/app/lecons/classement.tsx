import { useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Leaderboard } from "@/lib/types";
import { C, S } from "@/lib/theme";
import { Button, Card, Chip, Empty, ErrorView, Loading, Screen, Section, s as ui } from "@/components/ui";

const TONE = [C.gold, "#C9CFD8", "#A4622C"];

export default function Ranking() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [period, setPeriod] = useState("semaine");
  const q = useQuery({ queryKey: ["lessons", "leaderboard", period], enabled: !!user, queryFn: () => api<Leaderboard>(`/lessons/leaderboard?periode=${period}`) });
  const visibility = useMutation({
    mutationFn: (visible: boolean) => api("/lessons/leaderboard", { method: "PATCH", body: { visible } }),
    onSettled: () => qc.invalidateQueries({ queryKey: ["lessons", "leaderboard"] }),
  });
  if (!user) return <Screen><Card><Text style={ui.p}>Le classement des Leçons du culte est réservé aux membres connectés.</Text><Button title="Se connecter" onPress={() => router.push("/connexion")} style={{ marginTop: S.md }} /></Card></Screen>;
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const max = Math.max(1, ...q.data.churches.map((c) => c.points));
  return (
    <Screen onRefresh={() => q.refetch()}>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: S.md }}>
        {q.data.periods.map((p) => <Chip key={p.value} label={p.label} active={period === p.value} onPress={() => setPeriod(p.value)} />)}
      </View>
      <Section title="Membres">
        {q.data.members.length === 0 ? <Empty text="Personne n'a encore marqué de points sur cette période." /> : (
          <Card>
            {q.data.members.map((r) => (
              <View key={r.userId} style={[st.row, r.me && st.me]}>
                <View style={[st.rank, { backgroundColor: TONE[r.rank - 1] ?? C.mist }]}><Text style={st.rankText}>{r.rank}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={st.name} numberOfLines={1}>{r.me ? `${r.name} (vous)` : r.name}</Text>
                  <Text style={ui.small} numberOfLines={1}>{[r.church, `${r.answers} leçon${r.answers > 1 ? "s" : ""}`, r.podiums ? `${r.podiums} retenue${r.podiums > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")}</Text>
                </View>
                <Text style={st.pts}>{r.points} pts</Text>
              </View>
            ))}
          </Card>
        )}
      </Section>
      {q.data.churches.length > 0 && (
        <Section title="Églises">
          <Card>
            {q.data.churches.map((c) => (
              <View key={c.church} style={{ marginBottom: S.md }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={ui.p} numberOfLines={1}>{c.church}</Text><Text style={st.pts}>{c.points} pts</Text></View>
                <View style={st.track}><View style={[st.fill, { width: `${Math.max(3, (c.points / max) * 100)}%` }]} /></View>
              </View>
            ))}
          </Card>
        </Section>
      )}
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
          <Text style={[ui.p, { flex: 1 }]}>Apparaître sous mon nom dans le classement</Text>
          <Switch value={q.data.visible} onValueChange={(v) => visibility.mutate(v)} trackColor={{ true: C.blue }} />
        </View>
        <Text style={[ui.small, { marginTop: S.sm }]}>Vos points comptent dans tous les cas, pour vous et pour votre église. Le classement repart de zéro chaque lundi et chaque premier du mois.</Text>
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: S.md, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 10 },
  me: { backgroundColor: "rgba(217,165,44,0.15)" },
  rank: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  rankText: { fontWeight: "800", color: C.deep, fontSize: 12 },
  name: { fontWeight: "700", color: C.deep },
  pts: { fontWeight: "800", color: C.blue },
  track: { height: 8, backgroundColor: C.mist, borderRadius: 4, marginTop: 4 },
  fill: { height: 8, backgroundColor: C.violet, borderRadius: 4 },
});
