import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { FlatList, ScrollView, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ClipCard } from "@/lib/types";
import { useMeta } from "@/lib/useMeta";
import { C, S } from "@/lib/theme";
import { Chip, Empty, ErrorView, Loading } from "@/components/ui";
import { ClipItem } from "@/components/cards";

export default function VideosScreen() {
  const params = useLocalSearchParams<{ audio?: string }>();
  const [kind, setKind] = useState<string | null>(null);
  const [audioOnly, setAudioOnly] = useState(params.audio === "1");
  useEffect(() => { if (params.audio === "1") setAudioOnly(true); }, [params.audio]);
  const meta = useMeta();
  const qs = [kind && `kind=${kind}`, audioOnly && "audio=1"].filter(Boolean).join("&");
  const list = useQuery({ queryKey: ["clips", kind, audioOnly], queryFn: () => api<{ clips: ClipCard[] }>(`/clips${qs ? `?${qs}` : ""}`) });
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
            <Chip label="🎧 Audio" active={audioOnly} onPress={() => setAudioOnly(!audioOnly)} />
            <Chip label="Toutes" active={!kind} onPress={() => setKind(null)} />
            {Object.entries(meta.data?.clipKinds ?? {}).map(([k, label]) => <Chip key={k} label={label} active={kind === k} onPress={() => setKind(kind === k ? null : k)} />)}
          </ScrollView>
        </View>
      }
      ListEmptyComponent={list.isPending ? <Loading /> : list.isError ? <ErrorView error={list.error} onRetry={() => list.refetch()} /> : <Empty text={audioOnly ? "Les prédications audio arrivent bientôt." : "Aucune vidéo dans cette catégorie."} />}
    />
  );
}
