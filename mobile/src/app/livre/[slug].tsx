import { ScrollView, Share, StyleSheet, Text, View, Pressable } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { BookDetail } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { C, S } from "@/lib/theme";
import { Button, Chip, ErrorView, Loading, Screen, Section, s as ui } from "@/components/ui";
import { BookCover } from "@/components/BookCover";

export default function BookScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const q = useQuery({ queryKey: ["book", slug], queryFn: () => api<BookDetail>(`/books/${slug}`) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const b = q.data;
  const details = [
    b.publishedOn && ["Parution", formatDate(b.publishedOn, { month: "long", year: "numeric" })],
    b.pages && ["Pages", String(b.pages)],
    b.formats.length > 0 && ["Formats", b.formats.map((f) => f.label).join(", ")],
    b.isbn && ["ISBN", b.isbn],
    b.price && ["Prix", b.price],
  ].filter(Boolean) as [string, string][];

  return (
    <Screen onRefresh={() => q.refetch()}>
      <Stack.Screen options={{ title: "Sophos" }} />
      <View style={{ alignItems: "center" }}>
        <BookCover book={b} large style={{ width: 190 }} />
      </View>
      <Text style={[ui.h1, { textAlign: "center", marginTop: S.lg }]}>{b.title}</Text>
      {b.subtitle ? <Text style={[ui.p, { textAlign: "center", color: C.muted, fontSize: 17 }]}>{b.subtitle}</Text> : null}
      <Text style={{ textAlign: "center", color: C.violet, fontWeight: "600", marginTop: S.sm }}>{b.author}</Text>
      {b.theme ? <View style={{ alignItems: "center", marginTop: S.sm }}><Chip label={b.theme} tone="gold" /></View> : null}

      <View style={{ gap: S.sm, marginTop: S.lg }}>
        {b.readUrl && <Button title="Lire" icon="book-outline" onPress={() => WebBrowser.openBrowserAsync(b.readUrl!)} />}
        {b.buyUrl && <Button title="Se procurer le livre" icon="bag-handle-outline" onPress={() => WebBrowser.openBrowserAsync(b.buyUrl!)}
          style={{ backgroundColor: C.gold, borderColor: C.gold }} />}
        <Button title="Partager" variant="ghost" icon="share-social-outline" onPress={() => Share.share({ message: `${b.title} — ${b.shareUrl}`, url: b.shareUrl })} />
      </View>

      {b.description ? <Text style={[ui.p, { fontSize: 16, lineHeight: 26, marginTop: S.xl }]}>{b.description}</Text> : null}
      {b.excerpt ? (
        <View style={st.quote}>
          <Text style={[ui.small, { fontWeight: "700", marginBottom: 6 }]}>EXTRAIT</Text>
          <Text style={ui.scripture}>{b.excerpt}</Text>
        </View>
      ) : null}
      {details.length > 0 && (
        <View style={st.details}>
          {details.map(([k, v]) => (
            <View key={k} style={st.row}><Text style={ui.small}>{k}</Text><Text style={[ui.p, { fontWeight: "600", flexShrink: 1, textAlign: "right" }]}>{v}</Text></View>
          ))}
        </View>
      )}
      {b.others.length > 0 && (
        <Section title="Dans la même bibliothèque">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.md }}>
            {b.others.map((o) => (
              <Pressable key={o.id} style={{ width: 110 }} onPress={() => router.push(`/livre/${o.slug}`)} accessibilityLabel={o.title}>
                <BookCover book={o} />
                <Text style={[ui.small, { color: C.ink, fontWeight: "600", marginTop: 6 }]} numberOfLines={2}>{o.title}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </Section>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  quote: { marginTop: S.lg, borderLeftWidth: 3, borderLeftColor: C.gold, paddingLeft: S.md, paddingVertical: S.sm },
  details: { marginTop: S.lg, backgroundColor: C.white, borderRadius: 14, padding: S.md, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  row: { flexDirection: "row", justifyContent: "space-between", gap: S.md, paddingVertical: 6 },
});
