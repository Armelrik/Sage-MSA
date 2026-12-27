import { Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Understanding } from "@/lib/types";
import { C, S } from "@/lib/theme";
import { Card, Empty, ErrorView, Loading, Screen, s as ui } from "@/components/ui";
import { RichText } from "@/components/RichText";

export default function CharterScreen() {
  const q = useQuery({ queryKey: ["understanding"], queryFn: () => api<Understanding>("/understanding") });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const c = q.data.charter;
  if (!c) return <Empty text="La charte sera bientôt publiée." />;
  return (
    <Screen>
      <Text style={ui.h1}>{c.title}</Text>
      {c.subtitle ? <Text style={[ui.p, { color: C.muted }]}>{c.subtitle}</Text> : null}
      <Text style={[ui.h2, { marginTop: S.lg }]}>Les fondements</Text>
      {c.foundations.map((f, i) => (
        <Card key={i} style={{ marginTop: S.sm, flexDirection: "row", gap: S.md }}>
          <Text style={{ color: C.gold, fontWeight: "800" }}>{i + 1}</Text><Text style={[ui.p, { flex: 1 }]}>{f}</Text>
        </Card>
      ))}
      <Text style={[ui.h2, { marginTop: S.lg }]}>Quatre distinctions dans chaque enseignement</Text>
      {c.distinctions.map((d, i) => (
        <Card key={i} style={{ marginTop: S.sm }}>
          <Text style={{ fontWeight: "800", color: C.deep }}>{i + 1}. {d.title}</Text>
          <Text style={[ui.p, { marginTop: 2 }]}>{d.text}</Text>
        </Card>
      ))}
      {c.note.length > 0 && <View style={{ marginTop: S.lg }}><RichText blocks={c.note} /></View>}
    </Screen>
  );
}
