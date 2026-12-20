import { useState } from "react";
import { FlatList, ScrollView, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { TestimonyCard } from "@/lib/types";
import { useMeta } from "@/lib/useMeta";
import { C, S } from "@/lib/theme";
import { Button, Chip, Empty, ErrorView, Loading, s as ui } from "@/components/ui";
import { TestimonyItem } from "@/components/cards";

export default function TestimoniesScreen() {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const meta = useMeta();
  const list = useQuery({
    queryKey: ["testimonies", search, category],
    queryFn: () => api<{ testimonies: TestimonyCard[] }>(`/testimonies?${new URLSearchParams({ ...(search && { q: search }), ...(category && { category }) })}`),
  });
  return (
    <FlatList
      style={{ backgroundColor: C.mist }}
      contentContainerStyle={{ padding: S.lg, paddingBottom: 80 }}
      data={list.data?.testimonies ?? []}
      keyExtractor={(t) => t.id}
      renderItem={({ item }) => <TestimonyItem t={item} />}
      refreshing={list.isRefetching}
      onRefresh={() => list.refetch()}
      ListHeaderComponent={
        <View style={{ marginBottom: S.md }}>
          <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => setSearch(q.trim())} returnKeyType="search"
            placeholder="Rechercher un témoignage, un verset…" placeholderTextColor="#9AA3B5" style={ui.input} accessibilityLabel="Rechercher un témoignage" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: S.md, marginHorizontal: -S.lg }} contentContainerStyle={{ gap: 8, paddingHorizontal: S.lg }}>
            <Chip label="Tous" active={!category} onPress={() => setCategory(null)} />
            {meta.data?.categories.map((c) => <Chip key={c.id} label={c.name} active={category === c.slug} onPress={() => setCategory(category === c.slug ? null : c.slug)} />)}
          </ScrollView>
          <Button title="Partager mon témoignage" variant="gold" icon="create-outline" onPress={() => router.push("/partager")} style={{ marginTop: S.md }} />
        </View>
      }
      ListEmptyComponent={list.isPending ? <Loading /> : list.isError ? <ErrorView error={list.error} onRetry={() => list.refetch()} /> : <Empty text="Aucun témoignage ne correspond." />}
    />
  );
}
