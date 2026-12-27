import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams, type Href } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import type { BookSheet } from "@/lib/types";
import { C, R, S } from "@/lib/theme";
import { Button, Card, ErrorView, Loading, Screen, s as ui } from "@/components/ui";
import { RichText, Segs } from "@/components/RichText";

/** Fiche d'un livre : idée centrale, 14 rubriques, principes, connexions. */
export default function BookSheetScreen() {
  const { osis } = useLocalSearchParams<{ osis: string }>();
  const q = useQuery({ queryKey: ["understanding-book", osis], queryFn: () => api<BookSheet>(`/understanding/books/${osis}`) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const { book, group, sheet, pending, prev, next } = q.data;
  const color = group.color;
  return (
    <>
      <Stack.Screen options={{ title: book.name }} />
      <Screen onRefresh={() => q.refetch()} padded={false}>
        <View style={[st.hero, { backgroundColor: color }]}>
          <Pressable onPress={() => router.push(`/comprendre/groupe/${group.key}` as Href)}><Text style={st.crumb}>{group.name} ›</Text></Pressable>
          <Text style={st.title}>{book.name}</Text>
          <Text style={st.meta}>{book.chapters} chapitre{book.chapters > 1 ? "s" : ""} · {book.testament === "AT" ? "Ancien Testament" : "Nouveau Testament"}</Text>
          {sheet?.subtitle ? <Text style={st.subtitle}>{sheet.subtitle}</Text> : null}
          {sheet?.summary ? <Text style={st.summary}>{sheet.summary}</Text> : null}
          <Button title={`Lire ${book.name}`} icon="book-outline" variant="ghost" style={{ marginTop: S.md, alignSelf: "flex-start" }}
            onPress={() => router.push({ pathname: "/bible", params: { book: book.osis, chapter: "1" } })} />
        </View>
        <View style={{ padding: S.lg, gap: S.md }}>
          {sheet && sheet.centralIdea.length > 0 && (
            <View style={[st.idea, { borderLeftColor: color }]}>
              <Text style={{ fontWeight: "800", color: C.deep, marginBottom: 4 }}>Idée centrale</Text>
              <Segs segs={sheet.centralIdea} />
            </View>
          )}
          {sheet?.sections.map((s) => (
            <Card key={s.key}>
              <Text style={st.h}><Text style={{ color }}>{String(s.n).padStart(2, "0")}  </Text>{s.title}</Text>
              <RichText blocks={s.body} />
            </Card>
          ))}
          {sheet && sheet.principles.length > 0 && (
            <Card>
              <Text style={st.h}>Principes</Text>
              {sheet.principles.map((p, i) => (
                <View key={i} style={st.row}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", gap: S.sm }}>
                    <Text style={{ fontWeight: "800", color }}>{p.principle}</Text>
                    <Segs segs={p.ref} style={{ fontSize: 13 }} />
                  </View>
                  <Segs segs={p.teaching} style={{ fontSize: 14 }} />
                </View>
              ))}
            </Card>
          )}
          {sheet && sheet.connections.length > 0 && (
            <Card>
              <Text style={st.h}>Connexions avec {book.testament === "AT" ? "le Nouveau Testament" : "l'Ancien Testament"}</Text>
              {sheet.connections.map((x, i) => (
                <View key={i} style={st.row}>
                  <Segs segs={x.from} style={{ fontSize: 14, color: C.muted }} />
                  <View style={{ flexDirection: "row", gap: 6, alignItems: "flex-start" }}>
                    <Ionicons name="arrow-forward" size={16} color={color} style={{ marginTop: 3 }} />
                    <View style={{ flex: 1 }}><Segs segs={[...x.to, ...(x.ref.length ? [{ text: " — " }, ...x.ref] : [])]} style={{ fontSize: 14, fontWeight: "600" }} /></View>
                  </View>
                </View>
              ))}
            </Card>
          )}
          {pending.length > 0 && (
            <View style={st.pending}>
              <Text style={{ fontWeight: "700", color: C.deep }}>{sheet ? "Rubriques en préparation" : "Fiche en préparation"}</Text>
              <Text style={[ui.small, { marginTop: 4, marginBottom: S.sm }]}>Chaque livre est étudié selon les mêmes 14 rubriques.</Text>
              {pending.map((p) => <Text key={p.n} style={[ui.small, { marginTop: 2 }]}><Text style={{ fontWeight: "700", color: C.ink }}>{String(p.n).padStart(2, "0")} {p.title}</Text> — {p.hint}</Text>)}
            </View>
          )}
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: S.sm }}>
            {prev ? <Button title={`‹ ${prev.name}`} variant="ghost" onPress={() => router.replace(`/comprendre/livre/${prev.osis}` as Href)} /> : <View />}
            {next ? <Button title={`${next.name} ›`} variant="ghost" onPress={() => router.replace(`/comprendre/livre/${next.osis}` as Href)} /> : null}
          </View>
        </View>
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  hero: { padding: S.lg, paddingBottom: S.xl },
  crumb: { color: "rgba(255,255,255,0.8)", fontWeight: "600" },
  title: { color: C.white, fontSize: 30, fontWeight: "800", marginTop: 4 },
  meta: { color: "rgba(255,255,255,0.85)", marginTop: 2 },
  subtitle: { color: C.white, fontSize: 18, fontWeight: "700", marginTop: S.md },
  summary: { color: "rgba(255,255,255,0.92)", marginTop: 4, lineHeight: 21 },
  idea: { backgroundColor: C.white, borderRadius: R.md, padding: S.lg, borderLeftWidth: 4 },
  h: { fontSize: 17, fontWeight: "800", color: C.deep, marginBottom: S.sm },
  row: { paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line, gap: 4 },
  pending: { backgroundColor: C.white, borderRadius: R.md, padding: S.lg, borderWidth: 1, borderColor: C.line },
});
