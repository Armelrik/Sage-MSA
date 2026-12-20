import { Share, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { NewsDetail } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { C, S } from "@/lib/theme";
import { Button, Chip, ErrorView, Loading, Screen, s as ui } from "@/components/ui";

export default function ArticleScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const q = useQuery({ queryKey: ["article", slug], queryFn: () => api<NewsDetail>(`/news/${slug}`) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const n = q.data;
  return (
    <Screen padded={false} onRefresh={() => q.refetch()}>
      {n.image && <Image source={{ uri: n.image }} style={st.img} contentFit="cover" alt={n.title} />}
      <View style={{ padding: S.lg }}>
        <View style={{ flexDirection: "row", marginBottom: S.md }}><Chip label={n.category} tone="gold" /></View>
        <Text style={ui.h1}>{n.title}</Text>
        {n.subtitle ? <Text style={[ui.p, { fontSize: 17, color: C.muted, marginBottom: S.md }]}>{n.subtitle}</Text> : null}
        <Text style={[ui.small, { marginBottom: S.lg }]}>{n.author} · {formatDate(n.publishedAt)}</Text>
        {n.body.map((p, i) => <Text key={i} style={[ui.p, { fontSize: 17, lineHeight: 28, marginBottom: S.md }]}>{p}</Text>)}
        <Button title="Partager" variant="ghost" icon="share-social-outline" style={{ marginTop: S.lg }}
          onPress={() => Share.share({ message: `${n.title} — ${n.shareUrl}`, url: n.shareUrl })} />
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({ img: { width: "100%", aspectRatio: 16 / 9, backgroundColor: C.line } });
