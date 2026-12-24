import { Linking, Platform, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import type { EventDetail } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/format";
import { useMeta } from "@/lib/useMeta";
import { C, R, S } from "@/lib/theme";
import { Button, Card, Chip, ErrorView, Loading, Screen, Section, s as ui } from "@/components/ui";
import { ClipItem, TestimonyItem } from "@/components/cards";
import { RegisterCard } from "@/components/RegisterCard";

const STATUS: Record<string, string> = { annonce: "Annoncé", en_cours: "En cours", termine: "Terminé", annule: "Annulé" };

export default function EventScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const meta = useMeta();
  const q = useQuery({ queryKey: ["event", slug], queryFn: () => api<EventDetail>(`/events/${slug}`) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const e = q.data;
  const place = [e.venue, e.city, e.country].filter(Boolean).join(", ");
  const openMap = () => Linking.openURL(Platform.OS === "ios" ? `http://maps.apple.com/?q=${encodeURIComponent(place)}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`);
  return (
    <Screen onRefresh={() => q.refetch()} padded={false}>
      <Stack.Screen options={{ title: e.series ?? "Programme" }} />
      {e.poster && <Image source={{ uri: e.poster }} style={st.poster} contentFit="cover" alt={`Affiche : ${e.name}`} />}
      <View style={{ padding: S.lg }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: S.md }}>
          <Chip label={meta.data?.eventTypes[e.type] ?? e.type} tone="gold" />
          <Chip label={STATUS[e.status] ?? e.status} tone={e.status === "annule" ? "warn" : undefined} />
        </View>
        <Text style={ui.h1}>{e.name}</Text>
        {e.theme && <Text style={[ui.p, { color: C.violet, fontWeight: "600", marginBottom: S.md }]}>Thème : {e.theme}</Text>}
        <Card>
          <Row icon="calendar-outline" text={`${formatDate(e.startsAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${formatTime(e.startsAt)}`} />
          {e.endsAt && <Row icon="time-outline" text={`Jusqu'au ${formatDate(e.endsAt)} · ${formatTime(e.endsAt)}`} />}
          {place ? <Row icon="location-outline" text={place} /> : null}
          {e.church && <Row icon="business-outline" text={e.church} />}
          {place ? <Button title="Itinéraire" variant="ghost" icon="navigate-outline" onPress={openMap} style={{ marginTop: S.md }} /> : null}
        </Card>
        {e.registration && new Date(e.endsAt ?? e.startsAt).getTime() >= Date.now() && e.status !== "annule" && <RegisterCard e={e} />}
        {e.description ? <Text style={[ui.p, { marginVertical: S.md }]}>{e.description}</Text> : null}
        {e.sessions.length > 0 && (
          <Section title="Déroulement">
            {e.sessions.map((s, i) => <Row key={i} icon="ellipse" small text={`${formatDate(s.date, { weekday: "short", day: "numeric", month: "short" })} · ${formatTime(s.date)} — ${s.label}`} />)}
          </Section>
        )}
        {e.speakers.length > 0 && (
          <Section title="Intervenants">
            {e.speakers.map((sp) => (
              <View key={sp.id} style={st.speaker}>
                {sp.photo ? <Image alt="" source={{ uri: sp.photo }} style={st.avatar} /> : <View style={[st.avatar, { alignItems: "center", justifyContent: "center" }]}><Ionicons name="person" size={22} color={C.muted} /></View>}
                <View style={{ flex: 1 }}><Text style={{ fontWeight: "700", color: C.ink }}>{sp.name}</Text><Text style={ui.small}>{sp.role}</Text></View>
              </View>
            ))}
          </Section>
        )}
        {e.clips.length > 0 && <Section title="Vidéos">{e.clips.map((c) => <ClipItem key={c.id} c={c} wide />)}</Section>}
        {e.testimonies.length > 0 && <Section title="Témoignages">{e.testimonies.map((t) => <TestimonyItem key={t.id} t={t} />)}</Section>}
      </View>
    </Screen>
  );
}

function Row({ icon, text, small }: { icon: keyof typeof Ionicons.glyphMap; text: string; small?: boolean }) {
  return (
    <View style={{ flexDirection: "row", gap: S.sm, alignItems: small ? "center" : "flex-start", marginVertical: 4 }}>
      <Ionicons name={icon} size={small ? 8 : 18} color={small ? C.gold : C.sky} />
      <Text style={[ui.p, { flex: 1 }]}>{text}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  poster: { width: "100%", aspectRatio: 16 / 9, backgroundColor: C.deep },
  speaker: { flexDirection: "row", gap: S.md, alignItems: "center", marginBottom: S.md },
  avatar: { width: 48, height: 48, borderRadius: R.pill, backgroundColor: C.line },
});
