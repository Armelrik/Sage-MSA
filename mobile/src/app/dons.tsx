import { Linking, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import type { Donations } from "@/lib/types";
import { C, S } from "@/lib/theme";
import { Button, Card, ErrorView, Loading, Screen, s as ui } from "@/components/ui";

/** Dons et offrandes : ouvre la plateforme de la MSA dans le navigateur (aucun paiement dans l'application). */
export default function DonationsScreen() {
  const q = useQuery({ queryKey: ["donations"], queryFn: () => api<Donations>("/donations") });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data;
  const lines = d.details.split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <Screen>
      <Card style={{ backgroundColor: C.deep, alignItems: "center" }}>
        <Ionicons name="heart" size={36} color={C.gold} />
        <Text style={{ color: C.white, fontSize: 22, fontWeight: "800", marginTop: S.sm, textAlign: "center" }}>{d.title}</Text>
        <Text style={{ color: "#C8D3EC", marginTop: S.sm, textAlign: "center", lineHeight: 21 }}>{d.message}</Text>
      </Card>
      <Text style={[ui.scripture, { textAlign: "center", marginVertical: S.lg }]}>
        « Que chacun donne comme il l&apos;a résolu en son cœur, sans tristesse ni contrainte ; car Dieu aime celui qui donne avec joie. » — 2 Corinthiens 9:7
      </Text>
      {d.url ? (
        <>
          <Button title="Faire un don sur la plateforme MSA" variant="gold" icon="open-outline" onPress={() => Linking.openURL(d.url!)} />
          <Text style={[ui.small, { textAlign: "center", marginTop: S.sm }]}>Le paiement (Mobile Money, carte) se fait sur la plateforme sécurisée de la MSA, dans votre navigateur.</Text>
        </>
      ) : <Card><Text style={ui.p}>La plateforme de dons en ligne sera bientôt accessible ici.</Text></Card>}
      {lines.length > 0 && (
        <View style={{ marginTop: S.lg }}>
          <Card><Text style={ui.h2}>Autres moyens de donner</Text>{lines.map((l, i) => <Text key={i} selectable style={[ui.p, { marginTop: 6 }]}>{l}</Text>)}</Card>
        </View>
      )}
    </Screen>
  );
}
