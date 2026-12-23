import { useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import type { BookCard } from "@/lib/types";
import { C, S } from "@/lib/theme";
import { Chip, ErrorView, Loading, s as ui } from "@/components/ui";
import { BookCover } from "@/components/BookCover";

export default function SophosScreen() {
  const [theme, setTheme] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const cols = width >= 700 ? 4 : 2;
  const q = useQuery({ queryKey: ["books"], queryFn: () => api<{ themes: string[]; books: BookCard[] }>("/books") });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const list = theme ? q.data.books.filter((b) => b.theme === theme) : q.data.books;

  return (
    <FlatList
      key={cols}
      data={list}
      numColumns={cols}
      keyExtractor={(b) => b.id}
      style={{ backgroundColor: C.mist }}
      contentContainerStyle={{ padding: S.lg, paddingBottom: S.xxl * 2 }}
      columnWrapperStyle={{ gap: S.lg }}
      refreshing={q.isRefetching}
      onRefresh={() => q.refetch()}
      ListHeaderComponent={
        <View style={{ marginBottom: S.lg }}>
          <View style={st.hero}>
            <Text style={st.kicker}>BIBLIOTHÈQUE SOPHOS</Text>
            <Text style={st.heroTitle}>Les livres du Pasteur Jacques Amessan</Text>
            <Text style={st.heroText}>Des enseignements pour grandir dans la sagesse, la prière et l&apos;adoration.</Text>
          </View>
          {q.data.themes.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm, marginTop: S.lg }}>
              <Chip label="Tous" active={!theme} onPress={() => setTheme(null)} />
              {q.data.themes.map((t) => <Chip key={t} label={t} active={theme === t} onPress={() => setTheme(t)} />)}
            </ScrollView>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={[ui.center, { minHeight: 200 }]}>
          <Ionicons name="library-outline" size={42} color={C.gold} />
          <Text style={[ui.h2, { marginTop: S.md }]}>Les livres arrivent bientôt</Text>
          <Text style={[ui.p, { textAlign: "center", color: C.muted }]}>Le catalogue de la bibliothèque Sophos est en cours de mise en ligne.</Text>
        </View>
      }
      renderItem={({ item }) => (
        <Pressable style={{ flex: 1 / cols, marginBottom: S.xl }} onPress={() => router.push(`/livre/${item.slug}`)} accessibilityRole="link" accessibilityLabel={item.title}>
          <BookCover book={item} />
          <Text style={st.title} numberOfLines={2}>{item.title}</Text>
          {item.subtitle ? <Text style={ui.small} numberOfLines={2}>{item.subtitle}</Text> : null}
          {item.featured && <Text style={st.badge}>À la une</Text>}
        </Pressable>
      )}
    />
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: "#2a1f5c", borderRadius: 16, padding: S.lg },
  kicker: { color: C.gold, fontWeight: "700", fontSize: 12, letterSpacing: 1.5 },
  heroTitle: { color: C.white, fontSize: 20, fontWeight: "800", marginTop: 6 },
  heroText: { color: "#C8D3EC", marginTop: 6, lineHeight: 20 },
  title: { marginTop: S.sm, fontWeight: "700", color: C.deep, fontSize: 15 },
  badge: { alignSelf: "flex-start", marginTop: 4, backgroundColor: "#FBF3DF", color: C.warn, fontSize: 11, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: "hidden" },
});
