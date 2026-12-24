import { useState } from "react";
import { FlatList, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Prayer } from "@/lib/types";
import { C, R, S } from "@/lib/theme";
import { Button, Card, Chip, Empty, ErrorView, Loading, Notice, s as ui } from "@/components/ui";
import { PrayerItem } from "@/components/PrayerItem";

const SCOPES = [["tous", "Tous"], ["exauces", "Exaucées"], ["miens", "Mes sujets"]] as const;

export default function PrayerScreen() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [scope, setScope] = useState<string>("tous");
  const [category, setCategory] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [body, setBody] = useState("");
  const [cat, setCat] = useState("autre");
  const [anonymous, setAnonymous] = useState(false);
  const list = useQuery({
    queryKey: ["prayers", scope, category], enabled: !!user,
    queryFn: () => api<{ categories: { value: string; label: string }[]; prayers: Prayer[] }>(`/prayers?scope=${scope}${category ? `&category=${category}` : ""}`),
  });
  const create = useMutation({
    mutationFn: () => api<{ prayer: Prayer }>("/prayers", { body: { body, category: cat, anonymous } }),
    onSuccess: () => { setBody(""); setWriting(false); setAnonymous(false); qc.invalidateQueries({ queryKey: ["prayers"] }); },
  });

  if (!user) {
    return (
      <View style={{ flex: 1, padding: S.lg, backgroundColor: C.mist }}>
        <Hero />
        <Card><Text style={ui.p}>Les sujets de prière sont partagés entre membres du réseau. Connectez-vous pour les lire, prier avec eux et partager les vôtres.</Text>
          <Button title="Se connecter" onPress={() => router.push("/connexion")} style={{ marginTop: S.md }} /></Card>
      </View>
    );
  }
  const cats = list.data?.categories ?? [];
  return (
    <FlatList
      style={{ backgroundColor: C.mist }}
      contentContainerStyle={{ padding: S.lg, paddingBottom: 120 }}
      data={list.data?.prayers ?? []}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => <PrayerItem p={item} />}
      refreshing={list.isRefetching}
      onRefresh={() => list.refetch()}
      ListHeaderComponent={
        <View>
          <Hero />
          {writing ? (
            <Card>
              <Text style={ui.h2}>Partager un sujet de prière</Text>
              <TextInput value={body} onChangeText={setBody} multiline maxLength={1000} placeholder="Pour quoi voulez-vous que les membres prient avec vous ?"
                placeholderTextColor={C.muted} style={{ borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: S.md, minHeight: 100, color: C.ink, backgroundColor: C.white, textAlignVertical: "top", marginTop: S.sm }} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginTop: S.md }}>
                {cats.map((c) => <Chip key={c.value} label={c.label} active={cat === c.value} onPress={() => setCat(c.value)} />)}
              </ScrollView>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: S.md }}>
                <Text style={ui.p}>Publier anonymement</Text>
                <Switch value={anonymous} onValueChange={setAnonymous} trackColor={{ true: C.blue }} />
              </View>
              <Text style={[ui.small, { marginTop: S.sm }]}>Visible uniquement par les membres connectés. Évitez les détails trop personnels.</Text>
              {create.error && <Notice tone="danger">{create.error.message}</Notice>}
              <View style={{ flexDirection: "row", gap: S.sm, marginTop: S.md }}>
                <Button title="Annuler" variant="ghost" onPress={() => setWriting(false)} style={{ flex: 1 }} />
                <Button title="Publier" onPress={() => create.mutate()} loading={create.isPending} disabled={body.trim().length < 10} style={{ flex: 1 }} />
              </View>
            </Card>
          ) : (
            <Button title="Partager un sujet de prière" variant="gold" icon="add-circle-outline" onPress={() => setWriting(true)} style={{ marginBottom: S.md }} />
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S.lg }} contentContainerStyle={{ gap: 8, paddingHorizontal: S.lg, marginBottom: S.sm }}>
            {SCOPES.map(([k, l]) => <Chip key={k} label={l} active={scope === k} onPress={() => setScope(k)} />)}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S.lg }} contentContainerStyle={{ gap: 8, paddingHorizontal: S.lg, marginBottom: S.md }}>
            <Chip label="Toutes" active={!category} onPress={() => setCategory(null)} />
            {cats.map((c) => <Chip key={c.value} label={c.label} active={category === c.value} onPress={() => setCategory(category === c.value ? null : c.value)} />)}
          </ScrollView>
        </View>
      }
      ListEmptyComponent={list.isPending ? <Loading /> : list.isError ? <ErrorView error={list.error} onRetry={() => list.refetch()} />
        : <Empty text={scope === "miens" ? "Vous n'avez pas encore partagé de sujet." : "Aucun sujet pour l'instant. Soyez le premier à partager le vôtre."} />}
    />
  );
}

function Hero() {
  return (
    <Card style={{ backgroundColor: C.deep, marginBottom: S.md }}>
      <Text style={{ color: C.gold, fontWeight: "700", fontSize: 12, letterSpacing: 1 }}>PRIÈRE</Text>
      <Text style={{ color: C.white, fontSize: 20, fontWeight: "800", marginTop: 4 }}>Portons-nous les uns les autres</Text>
      <Text style={{ color: "#C8D3EC", marginTop: 6, lineHeight: 20 }}>« Priez les uns pour les autres, afin que vous soyez guéris. » — Jacques 5:16</Text>
    </Card>
  );
}
