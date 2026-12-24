import { Share, Text, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ClipDetail } from "@/lib/types";
import { useMeta } from "@/lib/useMeta";
import { clipDuration, formatDate, timecode } from "@/lib/format";
import { C, S } from "@/lib/theme";
import { Button, Card, Chip, ErrorView, Loading, Screen, Section, s as ui } from "@/components/ui";
import { TestimonyItem } from "@/components/cards";
import { VideoPlayer } from "@/components/VideoPlayer";
import { useAudio } from "@/lib/audio";

export default function VideoScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const meta = useMeta();
  const audio = useAudio();
  const q = useQuery({ queryKey: ["clip", slug], queryFn: () => api<ClipDetail>(`/clips/${slug}`) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const c = q.data;
  const d = clipDuration(c);
  return (
    <Screen onRefresh={() => q.refetch()}>
      <Stack.Screen options={{ title: meta.data?.clipKinds[c.kind] ?? "Vidéo" }} />
      <VideoPlayer embedUrl={c.embedUrl} watchUrl={c.watchUrl} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: S.lg }}>
        <Chip label={c.isFullVideo ? "Vidéo intégrale" : `Extrait ${timecode(c.startSeconds)}${c.endSeconds != null ? ` → ${timecode(c.endSeconds)}` : ""}`} tone="gold" />
        {d ? <Chip label={d} /> : null}
      </View>
      <Text style={[ui.h1, { marginTop: S.md }]}>{c.title}</Text>
      <Text style={ui.small}>{[c.speaker?.name, c.date && formatDate(c.date)].filter(Boolean).join(" · ")}</Text>
      {c.audioUrl && (
        <Card style={{ marginTop: S.md, flexDirection: "row", alignItems: "center", gap: S.md }}>
          <Button title={audio.track?.src === c.audioUrl && audio.playing ? "Pause" : audio.track?.src === c.audioUrl ? "Reprendre" : "Écouter"}
            variant="gold" icon={audio.track?.src === c.audioUrl && audio.playing ? "pause" : "headset-outline"}
            onPress={() => audio.track?.src === c.audioUrl ? audio.toggle() : audio.play({ id: c.id, slug: c.slug, title: c.title, artist: c.speaker?.name ?? "MSA", cover: c.cover, src: c.audioUrl! })} />
          <Text style={[ui.small, { flex: 1 }]}>Version audio : l&apos;écoute continue écran verrouillé.</Text>
        </Card>
      )}
      {c.description ? <Text style={[ui.p, { marginTop: S.md }]}>{c.description}</Text> : null}
      {c.event && <Button title={c.event.name} variant="ghost" icon="calendar-outline" onPress={() => router.push(`/programme/${c.event!.slug}`)} style={{ marginTop: S.lg }} />}

      {c.verseTexts.length > 0 && (
        <Section title="Versets cités">
          {c.verseTexts.map((v) => (
            <Card key={v.ref} label={v.ref}
              onPress={() => router.push({ pathname: "/bible", params: { book: v.refObj.book, chapter: String(v.refObj.chapter), verse: String(v.refObj.verseStart || 1) } })}>
              <Text style={{ color: C.sky, fontWeight: "700" }}>{v.ref}</Text>
              {v.text && <Text style={[ui.scripture, { marginTop: 6 }]}>« {v.text} »</Text>}
            </Card>
          ))}
        </Section>
      )}

      {c.testimonies.length > 0 && (
        <Section title="Témoignages liés">{c.testimonies.map((t) => <TestimonyItem key={t.id} t={t} />)}</Section>
      )}
      <Button title="Partager" variant="ghost" icon="share-social-outline" style={{ marginTop: S.xl }}
        onPress={() => Share.share({ message: `${c.title} — ${c.watchUrl}`, url: c.watchUrl })} />
    </Screen>
  );
}
