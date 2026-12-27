import { Text, View } from "react-native";
import { router, Stack, useLocalSearchParams, type Href } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { GroupDetail } from "@/lib/types";
import { C, S } from "@/lib/theme";
import { Card, ErrorView, Loading, Screen, s as ui } from "@/components/ui";
import { RichText } from "@/components/RichText";

export default function GroupScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const q = useQuery({ queryKey: ["understanding-group", key], queryFn: () => api<GroupDetail>(`/understanding/groups/${key}`) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const { group: g, books, sections } = q.data;
  return (
    <>
      <Stack.Screen options={{ title: g.name }} />
      <Screen onRefresh={() => q.refetch()} padded={false}>
        <View style={{ backgroundColor: g.color, padding: S.lg, paddingBottom: S.xl }}>
          <Text style={{ color: C.white, fontSize: 26, fontWeight: "800" }}>{g.name}</Text>
          <Text style={{ color: "rgba(255,255,255,0.85)" }}>{g.count} livre{g.count > 1 ? "s" : ""} · {g.testament === "AT" ? "Ancien Testament" : "Nouveau Testament"}</Text>
          {g.dimension ? <Text style={{ color: C.white, fontSize: 17, fontWeight: "700", marginTop: S.md }}>{g.dimension}</Text> : null}
          {g.summary.length > 0 && <View style={{ marginTop: S.sm }}><RichText blocks={g.summary} style={{ color: C.white }} /></View>}
        </View>
        <View style={{ padding: S.lg, gap: S.sm }}>
          {books.map((b) => (
            <Card key={b.osis} onPress={() => router.push(`/comprendre/livre/${b.osis}` as Href)} label={b.name}
              style={b.hasSheet ? { borderLeftWidth: 4, borderLeftColor: g.color } : undefined}>
              <Text style={{ fontWeight: "800", color: C.deep, fontSize: 15 }}>{b.name} <Text style={ui.small}>· {b.chapters} ch.</Text></Text>
              <Text style={[ui.small, { marginTop: 2 }]}>{b.subtitle || (b.hasSheet ? "Fiche disponible" : "Fiche en préparation")}</Text>
            </Card>
          ))}
          {sections.map((s) => (
            <Card key={s.key}>
              <Text style={{ fontSize: 17, fontWeight: "800", color: C.deep, marginBottom: S.sm }}>{s.title}</Text>
              <RichText blocks={s.body} />
            </Card>
          ))}
        </View>
      </Screen>
    </>
  );
}
