import { Share, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import type { TestimonyDetail } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { C, R, S } from "@/lib/theme";
import { Button, Card, Chip, ErrorView, Loading, Notice, Screen, Section, s as ui } from "@/components/ui";
import { ClipItem } from "@/components/cards";

const QUALIF: Record<string, string> = { soumis: "Soumis", verifie: "Vérifié par le comité", documente: "Documenté", publie: "Publié par le comité" };

export default function TestimonyScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const q = useQuery({ queryKey: ["testimony", slug], queryFn: () => api<TestimonyDetail>(`/testimonies/${slug}`) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const t = q.data;
  return (
    <Screen onRefresh={() => q.refetch()}>
      <Stack.Screen options={{ title: "Témoignage" }} />
      <View style={st.tags}>{t.categories.map((c) => <Chip key={c.id} label={c.name} />)}</View>
      <Text style={ui.h1}>{t.title}</Text>
      <Text style={[ui.p, { color: C.muted, fontSize: 17 }]}>{t.summary}</Text>
      <View style={st.meta}>
        <Text style={ui.small}>Par <Text style={{ fontWeight: "700", color: C.ink }}>{t.publicName}</Text>{t.church ? ` · ${t.church.name}` : ""}</Text>
        {t.eventDate ? <Text style={ui.small}>Vécu le {formatDate(t.eventDate)}</Text> : null}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Ionicons name="checkmark-circle" size={16} color={C.ok} />
          <Text style={[ui.small, { color: C.ok }]}>{QUALIF[t.qualification] ?? "Publié"}</Text>
        </View>
      </View>
      {t.story.map((p, i) => <Text key={i} style={[ui.p, { fontSize: 17, lineHeight: 28, marginBottom: S.md }]}>{p}</Text>)}
      {t.photos.map((p) => (
        <Image key={p.url} source={{ uri: p.url }} style={st.photo} contentFit="cover" alt={p.caption ?? "Photo jointe au témoignage"} />
      ))}

      {t.verses.length > 0 && (
        <Section title="Écritures associées">
          {t.verses.map((v, i) => (
            <Card key={i} onPress={() => router.push({ pathname: "/bible", params: { book: v.refObj.book, chapter: String(v.refObj.chapter), verse: String(v.refObj.verseStart) } })} label={v.ref}>
              <Text style={{ color: C.sky, fontWeight: "700" }}>{v.ref} <Text style={ui.small}>({v.version})</Text></Text>
              {v.text && <Text style={[ui.scripture, st.quote]}>« {v.text} »</Text>}
              <Text style={[ui.small, { marginTop: 6 }]}>{v.association}{v.note ? ` — ${v.note}` : ""}</Text>
            </Card>
          ))}
        </Section>
      )}

      {t.clips.length > 0 && (
        <Section title="Prédication liée">{t.clips.map((c) => <ClipItem key={c.id} c={c} wide />)}</Section>
      )}

      <Button title="Partager ce témoignage" variant="ghost" icon="share-social-outline" style={{ marginTop: S.xl }}
        onPress={() => Share.share({ message: `${t.title} — ${t.shareUrl}`, url: t.shareUrl })} />
      <Notice>Ce témoignage a été examiné par le comité MSA avant sa publication.</Notice>
    </Screen>
  );
}

const st = StyleSheet.create({
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: S.md },
  meta: { gap: 4, marginVertical: S.lg, paddingVertical: S.md, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line },
  photo: { width: "100%", aspectRatio: 4 / 3, borderRadius: R.md, marginBottom: S.md, backgroundColor: C.line },
  quote: { marginTop: S.sm, borderLeftWidth: 3, borderLeftColor: C.gold, paddingLeft: S.md },
});
