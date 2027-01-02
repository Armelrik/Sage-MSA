import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import type { Home } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/format";
import { C, R, S } from "@/lib/theme";
import { Button, Card, ErrorView, Loading, Screen, Section, s as ui } from "@/components/ui";
import { ClipItem, EventItem, NewsItem, TestimonyItem } from "@/components/cards";
import { BookCover } from "@/components/BookCover";
import type { TestimonyCard } from "@/lib/types";

/** Témoignage à la une : grand encart violet, le récit en premier. */
function FeaturedTestimony({ t }: { t: TestimonyCard }) {
  return (
    <Pressable onPress={() => router.push(`/temoignage/${t.slug}`)} accessibilityRole="link" accessibilityLabel={`Témoignage à la une : ${t.title}`}
      style={({ pressed }) => [st.star, pressed && { opacity: 0.9 }]}>
      <Text style={st.starLabel}>✦ TÉMOIGNAGE À LA UNE</Text>
      <Text style={st.starTitle}>{t.title}</Text>
      <Text style={st.starSummary} numberOfLines={5}>« {t.summary} »</Text>
      <Text style={st.starMeta}>{t.publicName}{t.church ? ` · ${t.church}` : ""}</Text>
      {t.verses[0] && <Text style={st.starVerse}>📖 {t.verses[0]}</Text>}
      <Text style={st.starCta}>Lire le témoignage →</Text>
    </Pressable>
  );
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const LOGO = require("@/assets/images/logo-white.png");

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const q = useQuery({ queryKey: ["home"], queryFn: () => api<Home>("/home") });
  const unread = useQuery({ queryKey: ["me"], queryFn: () => api<{ unread: number }>("/me"), enabled: !!user });

  return (
    <View style={{ flex: 1, backgroundColor: C.mist }}>
      <View style={[st.header, { paddingTop: insets.top + S.sm }]}>
        <Image source={LOGO} style={st.logo} contentFit="contain" alt="MSA" />
        <View style={{ flex: 1 }}>
          <Text style={st.brand}>Sage <Text style={{ color: C.gold }}>MSA</Text></Text>
          <Text style={st.tagline}>Maison de Sagesse et d&apos;Adoration</Text>
        </View>
        <Pressable onPress={() => router.push("/recherche")} accessibilityLabel="Rechercher" hitSlop={8} style={st.iconBtn}>
          <Ionicons name="search" size={22} color={C.white} />
        </Pressable>
        <Pressable onPress={() => router.push(user ? "/notifications" : "/connexion")} accessibilityLabel="Notifications" hitSlop={8} style={st.iconBtn}>
          <Ionicons name="notifications-outline" size={22} color={C.white} />
          {!!unread.data?.unread && <View style={st.badge}><Text style={st.badgeText}>{unread.data.unread > 9 ? "9+" : unread.data.unread}</Text></View>}
        </Pressable>
      </View>
      {q.isPending ? <Loading /> : q.isError ? <ErrorView error={q.error} onRetry={() => q.refetch()} /> : (
        <Screen onRefresh={() => Promise.all([q.refetch(), unread.refetch()])}>
          <Card style={st.verse} onPress={() => router.push("/meditation")} label="Méditation du jour">
            <Text style={st.kicker}>Verset du jour · {q.data.verseOfDay.ref}</Text>
            <Text style={[ui.scripture, { color: C.white }]}>« {q.data.verseOfDay.text ?? "…"} »</Text>
            <View style={st.verseFoot}>
              <Text style={{ color: C.gold, fontWeight: "700" }}>Méditation du jour : {q.data.meditation.ref}</Text>
              <Ionicons name="arrow-forward" size={18} color={C.gold} />
            </View>
          </Card>

          {q.data.live && (
            <Card onPress={() => router.push("/direct")} label="Culte en direct" style={st.live}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={st.liveDot} /><Text style={st.liveKicker}>EN DIRECT</Text>
                <Ionicons name="play-circle" size={22} color={C.white} style={{ marginLeft: "auto" }} />
              </View>
              <Text style={{ color: C.white, fontSize: 18, fontWeight: "800", marginTop: 4 }}>{q.data.live.title}</Text>
              <Text style={{ color: "#FFE1E1", marginTop: 2 }}>Touchez pour regarder le culte</Text>
            </Card>
          )}

          {q.data.lesson && (
            <Card onPress={() => router.push(`/lecons/${q.data.lesson!.id}`)} label="Leçons du culte" style={st.lesson}>
              <Text style={st.lessonKicker}>LEÇONS DU CULTE · QUESTION DE LA SEMAINE</Text>
              <Text style={ui.h2}>{q.data.lesson.title}</Text>
              <Text style={[ui.small, { marginTop: 4 }]}>{q.data.lesson.answerCount > 0 ? `${q.data.lesson.answerCount} leçon${q.data.lesson.answerCount > 1 ? "s" : ""} partagée${q.data.lesson.answerCount > 1 ? "s" : ""} · ` : ""}Proposez la vôtre et votez</Text>
            </Card>
          )}

          <View style={st.quick}>
            {([["hand-left-outline", "Prière", "/priere"], ["radio-outline", "Radio", "/radio"], ["headset-outline", "Écouter", "/videos?audio=1"], ["heart-outline", "Faire un don", "/dons"]] as const).map(([i, l, h]) => (
              <Card key={l} onPress={() => router.push(h as never)} label={l} style={st.quickItem}>
                <Ionicons name={i} size={22} color={l === "Faire un don" ? C.gold : C.blue} />
                <Text style={st.quickText}>{l}</Text>
              </Card>
            ))}
          </View>

          {(q.data.featuredTestimony || q.data.testimonies.length > 0) && (
            <Section title="Les œuvres de Dieu parmi nous" href="/temoignages">
              {q.data.featuredTestimony && <FeaturedTestimony t={q.data.featuredTestimony} />}
              {q.data.testimonies.slice(0, 2).map((t) => <TestimonyItem key={t.id} t={t} />)}
              <Button title="Partager mon témoignage" variant="gold" icon="create-outline" onPress={() => router.push("/partager")} />
            </Section>
          )}

          {q.data.featuredEvent && (
            <Section title="À la une">
              <Card style={{ padding: 0, overflow: "hidden" }} onPress={() => router.push(`/programme/${q.data.featuredEvent!.slug}`)} label={q.data.featuredEvent.name}>
                {q.data.featuredEvent.poster && <Image alt="" source={{ uri: q.data.featuredEvent.poster }} style={st.poster} contentFit="cover" />}
                <View style={{ padding: S.lg }}>
                  {q.data.featuredEvent.series && <Text style={st.series}>{q.data.featuredEvent.series}</Text>}
                  <Text style={ui.h2}>{q.data.featuredEvent.name}</Text>
                  <Text style={[ui.small, { marginTop: 4 }]}>
                    {formatDate(q.data.featuredEvent.startsAt, { weekday: "long", day: "numeric", month: "long" })} · {formatTime(q.data.featuredEvent.startsAt)} · {q.data.featuredEvent.venue || q.data.featuredEvent.city}
                  </Text>
                </View>
              </Card>
            </Section>
          )}

          {q.data.featuredClip && (
            <Section title="Prédication" href="/videos">
              <ClipItem c={q.data.featuredClip} wide />
            </Section>
          )}

          {q.data.clips.length > 0 && (
            <Section title="Extraits" href="/videos">
              <FlatList horizontal data={q.data.clips} keyExtractor={(c) => c.id} renderItem={({ item }) => <ClipItem c={item} />}
                showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S.lg }} contentContainerStyle={{ paddingHorizontal: S.lg }} />
            </Section>
          )}

          {q.data.upcoming.length > 0 && (
            <Section title="Prochains programmes" href="/programmes">
              {q.data.upcoming.slice(0, 3).map((e) => <EventItem key={e.id} e={e} />)}
            </Section>
          )}

          {q.data.news.length > 0 && (
            <Section title="News MSA" href="/news">
              {q.data.news.slice(0, 3).map((n) => <NewsItem key={n.id} n={n} />)}
            </Section>
          )}

          {q.data.books.length > 0 && (
            <Section title="Bibliothèque Sophos" href="/sophos">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.md }}>
                {q.data.books.map((b) => (
                  <Pressable key={b.id} style={{ width: 112 }} onPress={() => router.push(`/livre/${b.slug}`)} accessibilityLabel={b.title}>
                    <BookCover book={b} />
                    <Text style={[ui.small, { color: C.ink, fontWeight: "600", marginTop: 6 }]} numberOfLines={2}>{b.title}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </Section>
          )}

          {q.data.magazine && (
            <Section title="BTB Mag" href="/bdm">
              <Card onPress={() => router.push("/bdm")} label="BTB Mag" style={{ flexDirection: "row", gap: S.md, alignItems: "center" }}>
                {q.data.magazine.cover ? <Image alt="" source={{ uri: q.data.magazine.cover }} style={st.mag} contentFit="cover" /> : <View style={[st.mag, { backgroundColor: C.blue }]} />}
                <View style={{ flex: 1 }}>
                  <Text style={st.series}>{q.data.magazine.issue}</Text>
                  <Text style={ui.h3}>{q.data.magazine.title}</Text>
                  <Text style={ui.small}>{formatDate(q.data.magazine.date)}</Text>
                </View>
              </Card>
            </Section>
          )}
        </Screen>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  live: { backgroundColor: "#DC2626" },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.white },
  liveKicker: { color: C.white, fontWeight: "800", fontSize: 12, letterSpacing: 1 },
  lesson: { borderWidth: 2, borderColor: "rgba(217,165,44,0.55)", backgroundColor: "#FFFBF0" },
  lessonKicker: { color: C.violet, fontWeight: "700", fontSize: 11, letterSpacing: 0.8, marginBottom: 4 },
  star: { backgroundColor: C.violet, borderRadius: R.lg, padding: S.xl, marginBottom: S.md },
  starLabel: { color: C.gold, fontSize: 12, fontWeight: "700", letterSpacing: 1.2 },
  starTitle: { color: C.white, fontSize: 22, fontWeight: "800", marginTop: S.sm, lineHeight: 28 },
  starSummary: { color: "rgba(255,255,255,0.9)", fontSize: 16, lineHeight: 24, marginTop: S.md },
  starMeta: { color: C.white, fontWeight: "600", marginTop: S.md },
  starVerse: { color: C.gold, fontWeight: "700", marginTop: S.sm },
  starCta: { color: C.white, fontWeight: "700", marginTop: S.lg, textDecorationLine: "underline" },
  header: { backgroundColor: C.deep, flexDirection: "row", alignItems: "center", gap: S.md, paddingHorizontal: S.lg, paddingBottom: S.md },
  logo: { width: 34, height: 44 },
  brand: { color: C.white, fontSize: 22, fontWeight: "800" },
  tagline: { color: "#C9D3EA", fontSize: 12 },
  iconBtn: { padding: 6 },
  badge: { position: "absolute", top: 0, right: 0, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: "#E11D48", alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  badgeText: { color: C.white, fontSize: 10, fontWeight: "800" },
  verse: { backgroundColor: C.blue, borderColor: C.blue, padding: S.xl },
  kicker: { color: "#C9D3EA", fontSize: 13, fontWeight: "600", marginBottom: S.sm, textTransform: "uppercase", letterSpacing: 0.5 },
  verseFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: S.lg },
  poster: { width: "100%", aspectRatio: 4 / 5, maxHeight: 420, backgroundColor: C.deep },
  series: { color: C.violet, fontWeight: "700", fontSize: 13, marginBottom: 2 },
  mag: { width: 70, height: 96, borderRadius: R.sm },
  quick: { flexDirection: "row", gap: S.sm, marginTop: S.md },
  quickItem: { flex: 1, alignItems: "center", gap: 4, paddingVertical: S.md, marginBottom: 0 },
  quickText: { fontWeight: "700", color: C.ink, fontSize: 12 },
});
