import { useState } from "react";
import { ScrollView } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { NewsCard } from "@/lib/types";
import { S } from "@/lib/theme";
import { Chip, Empty, ErrorView, Loading, Screen } from "@/components/ui";
import { NewsItem } from "@/components/cards";

export default function NewsScreen() {
  const [cat, setCat] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ["news", cat],
    queryFn: () => api<{ categories: { slug: string; name: string }[]; news: NewsCard[] }>(`/news${cat ? `?category=${cat}` : ""}`),
    placeholderData: (p) => p,
  });
  return (
    <Screen onRefresh={() => q.refetch()}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm, marginBottom: S.lg }}>
        <Chip label="Toutes" active={!cat} onPress={() => setCat(null)} />
        {q.data?.categories.map((c) => <Chip key={c.slug} label={c.name} active={cat === c.slug} onPress={() => setCat(c.slug)} />)}
      </ScrollView>
      {q.isPending ? <Loading /> : q.isError ? <ErrorView error={q.error} onRetry={() => q.refetch()} />
        : q.data.news.length === 0 ? <Empty text="Aucun article dans cette rubrique." />
        : q.data.news.map((n) => <NewsItem key={n.id} n={n} />)}
    </Screen>
  );
}
