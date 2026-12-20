import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import type { ClipCard, EventCard, NewsCard, TestimonyCard } from "@/lib/types";
import { C, S } from "@/lib/theme";
import { Card, Empty, Loading, Screen, Section, s as ui } from "@/components/ui";
import { ClipItem, EventItem, NewsItem, TestimonyItem } from "@/components/cards";

type Results = {
  testimonies: TestimonyCard[]; clips: ClipCard[]; news: NewsCard[]; events: EventCard[];
  verses: { book: string; chapter: number; verse: number; text: string; ref: string }[];
};

export default function SearchScreen() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const q = useQuery({ queryKey: ["search", query], queryFn: () => api<Results>(`/search?q=${encodeURIComponent(query)}`), enabled: query.length >= 2 });
  const r = q.data;
  const total = r ? r.testimonies.length + r.clips.length + r.news.length + r.events.length + r.verses.length : 0;
  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
        <TextInput value={text} onChangeText={setText} onSubmitEditing={() => setQuery(text.trim())} autoFocus returnKeyType="search"
          placeholder="Témoignage, verset, prédication…" placeholderTextColor="#9AA3B5" style={[ui.input, { flex: 1 }]} accessibilityLabel="Rechercher" />
        <Pressable onPress={() => setQuery(text.trim())} accessibilityLabel="Lancer la recherche" style={{ padding: 10, backgroundColor: C.blue, borderRadius: 999 }}>
          <Ionicons name="search" size={20} color={C.white} />
        </Pressable>
      </View>
      {query.length < 2 ? <Empty text="Tapez au moins deux lettres : guérison, Marc 5, Jean 3:16…" />
        : q.isFetching ? <Loading />
        : q.isError ? <Empty text="La recherche n'a pas abouti. Réessayez." />
        : total === 0 ? <Empty text={`Aucun résultat pour « ${query} ».`} />
        : r && (
          <>
            {r.verses.length > 0 && (
              <Section title="Versets">
                {r.verses.slice(0, 8).map((v) => (
                  <Card key={v.ref} label={v.ref} onPress={() => router.push({ pathname: "/bible", params: { book: v.book, chapter: String(v.chapter), verse: String(v.verse) } })}>
                    <Text style={{ color: C.sky, fontWeight: "700" }}>{v.ref}</Text>
                    <Text style={ui.p} numberOfLines={3}>{v.text}</Text>
                  </Card>
                ))}
              </Section>
            )}
            {r.testimonies.length > 0 && <Section title="Témoignages">{r.testimonies.map((t) => <TestimonyItem key={t.id} t={t} />)}</Section>}
            {r.clips.length > 0 && <Section title="Vidéos">{r.clips.map((c) => <ClipItem key={c.id} c={c} wide />)}</Section>}
            {r.events.length > 0 && <Section title="Programmes">{r.events.map((e) => <EventItem key={e.id} e={e} />)}</Section>}
            {r.news.length > 0 && <Section title="News MSA">{r.news.map((n) => <NewsItem key={n.id} n={n} />)}</Section>}
          </>
        )}
    </Screen>
  );
}
