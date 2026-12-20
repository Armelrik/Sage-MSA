import { useState } from "react";
import { FlatList, ScrollView, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ClipCard } from "@/lib/types";
import { useMeta } from "@/lib/useMeta";
import { C, S } from "@/lib/theme";
import { Chip, Empty, ErrorView, Loading } from "@/components/ui";
import { ClipItem } from "@/components/cards";

export default function VideosScreen() {
  const [kind, setKind] = useState<string | null>(null);
  const meta = useMeta();
  const list = useQuery({ queryKey: ["clips", kind], queryFn: () => api<{ clips: ClipCard[] }>(`/clips${kind ? `?kind=${kind}` : ""}`) });
  return (
    <FlatList
      style={{ backgroundColor: C.mist }}
      contentContainerStyle={{ padding: S.lg, paddingBottom: 80 }}
      data={list.data?.clips ?? []}
      keyExtractor={(c) => c.id}
      renderItem={({ item }) => <ClipItem c={item} wide />}
      refreshing={list.isRefetching}
      onRefresh={() => list.refetch()}
      ListHeaderComponent={
        <View style={{ marginBottom: S.md }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S.lg }} contentContainerStyle={{ gap: 8, paddingHorizontal: S.lg }}>
            <Chip label="Toutes" active={!kind} onPress={() => setKind(null)} />
            {Object.entries(meta.data?.clipKinds ?? {}).map(([k, label]) => <Chip key={k} label={label} active={kind === k} onPress={() => setKind(kind === k ? null : k)} />)}
          </ScrollView>
        </View>
      }
      ListEmptyComponent={list.isPending ? <Loading /> : list.isError ? <ErrorView error={list.error} onRetry={() => list.refetch()} /> : <Empty text="Aucune vidéo dans cette catégorie." />}
    />
  );
}
