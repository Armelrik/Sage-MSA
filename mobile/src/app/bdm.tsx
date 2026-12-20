import { StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { MagazineIssue } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { C, R, S } from "@/lib/theme";
import { Button, Card, Empty, ErrorView, Loading, Screen, s as ui } from "@/components/ui";

export default function BdmScreen() {
  const q = useQuery({ queryKey: ["magazine"], queryFn: () => api<{ issues: MagazineIssue[] }>("/magazine") });
  return (
    <Screen onRefresh={() => q.refetch()}>
      <Text style={[ui.p, { color: C.muted, marginBottom: S.lg }]}>Le magazine de la Maison de Sagesse et d&apos;Adoration : enseignements, témoignages et vie du réseau.</Text>
      {q.isPending ? <Loading /> : q.isError ? <ErrorView error={q.error} onRetry={() => q.refetch()} />
        : q.data.issues.length === 0 ? <Empty text="Aucun numéro disponible pour le moment." />
        : q.data.issues.map((m) => (
          <Card key={m.id} onPress={() => WebBrowser.openBrowserAsync(m.url)} label={`Lire ${m.title}`}>
            <View style={{ flexDirection: "row", gap: S.md }}>
              {m.cover ? <Image alt="" source={{ uri: m.cover }} style={st.cover} contentFit="cover" /> : <View style={[st.cover, { backgroundColor: C.blue }]} />}
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.gold, fontWeight: "700" }}>{m.issue}</Text>
                <Text style={ui.h2}>{m.title}</Text>
                <Text style={ui.small}>{formatDate(m.date, { month: "long", year: "numeric" })}</Text>
                <Text style={[ui.p, { marginTop: 6 }]} numberOfLines={4}>{m.description}</Text>
              </View>
            </View>
            <Button title="Lire le numéro" icon="book-outline" onPress={() => WebBrowser.openBrowserAsync(m.url)} style={{ marginTop: S.md }} />
          </Card>
        ))}
    </Screen>
  );
}

const st = StyleSheet.create({ cover: { width: 96, aspectRatio: 3 / 4, borderRadius: R.sm, backgroundColor: C.line } });
