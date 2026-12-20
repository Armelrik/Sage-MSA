import { StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { ClipCard, EventCard, NewsCard, TestimonyCard } from "@/lib/types";
import { clipDuration, formatDate, formatTime } from "@/lib/format";
import { C, R, S } from "@/lib/theme";
import { Card, Chip, s as ui } from "./ui";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const FALLBACK = require("@/assets/images/cover-fallback.jpg");

export function TestimonyItem({ t }: { t: TestimonyCard }) {
  return (
    <Card onPress={() => router.push(`/temoignage/${t.slug}`)} label={t.title}>
      <Text style={ui.h3} numberOfLines={2}>{t.title}</Text>
      <Text style={[ui.p, { color: C.muted, marginTop: 4 }]} numberOfLines={3}>{t.summary}</Text>
      <View style={st.row}>
        <Text style={ui.small} numberOfLines={1}>{t.publicName}{t.church ? ` · ${t.church}` : ""}</Text>
      </View>
      {t.verses.length > 0 && (
        <View style={st.tags}>{t.verses.slice(0, 3).map((v) => <Chip key={v} label={v} tone="gold" />)}</View>
      )}
    </Card>
  );
}

export function ClipItem({ c, wide }: { c: ClipCard; wide?: boolean }) {
  const d = clipDuration(c);
  return (
    <Card onPress={() => router.push(`/video/${c.slug}`)} label={c.title} style={[{ padding: 0, overflow: "hidden" }, wide ? undefined : { width: 260, marginRight: S.md }]}>
      <View>
        <Image alt="" source={c.cover ? { uri: c.cover } : FALLBACK} placeholder={FALLBACK} style={st.cover} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
        <View style={st.play}><Ionicons name="play" size={22} color={C.white} /></View>
        {d ? <Text style={st.duration}>{d}</Text> : null}
      </View>
      <View style={{ padding: S.md }}>
        <Text style={ui.h3} numberOfLines={2}>{c.title}</Text>
        <Text style={[ui.small, { marginTop: 4 }]}>{c.isFullVideo ? "Vidéo intégrale" : "Extrait"}{c.date ? ` · ${formatDate(c.date, { day: "numeric", month: "short", year: "numeric" })}` : ""}</Text>
      </View>
    </Card>
  );
}

export function EventItem({ e }: { e: EventCard }) {
  return (
    <Card onPress={() => router.push(`/programme/${e.slug}`)} label={e.name} style={{ flexDirection: "row", gap: S.md, alignItems: "center" }}>
      <View style={st.date}>
        <Text style={st.day}>{formatDate(e.startsAt, { day: "numeric" })}</Text>
        <Text style={st.month}>{formatDate(e.startsAt, { month: "short" }).replace(".", "")}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={ui.h3} numberOfLines={2}>{e.name}</Text>
        <Text style={ui.small} numberOfLines={2}>{formatTime(e.startsAt)} · {e.venue || e.city}</Text>
        {e.status === "annule" && <Text style={[ui.small, { color: C.danger }]}>Annulé</Text>}
      </View>
      <Ionicons name="chevron-forward" size={18} color={C.muted} />
    </Card>
  );
}

export function NewsItem({ n }: { n: NewsCard }) {
  return (
    <Card onPress={() => router.push(`/article/${n.slug}`)} label={n.title} style={{ flexDirection: "row", gap: S.md }}>
      <Image alt="" source={n.image ? { uri: n.image } : FALLBACK} style={st.thumb} contentFit="cover" />
      <View style={{ flex: 1 }}>
        <Text style={ui.h3} numberOfLines={3}>{n.title}</Text>
        <Text style={[ui.small, { marginTop: 4 }]}>{formatDate(n.publishedAt, { day: "numeric", month: "short", year: "numeric" })}</Text>
      </View>
    </Card>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", marginTop: S.sm },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: S.sm },
  cover: { width: "100%", aspectRatio: 16 / 9, backgroundColor: C.deep },
  play: { position: "absolute", top: "50%", left: "50%", marginTop: -22, marginLeft: -22, width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(7,29,77,0.75)", alignItems: "center", justifyContent: "center" },
  duration: { position: "absolute", right: 8, bottom: 8, backgroundColor: "rgba(0,0,0,0.75)", color: C.white, fontSize: 12, fontWeight: "700", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: "hidden" },
  date: { width: 56, height: 60, borderRadius: R.sm + 2, backgroundColor: C.blue, alignItems: "center", justifyContent: "center" },
  day: { color: C.white, fontSize: 22, fontWeight: "800" },
  month: { color: C.gold, fontSize: 12, fontWeight: "700", textTransform: "uppercase" },
  thumb: { width: 92, height: 72, borderRadius: R.sm, backgroundColor: C.mist },
});
