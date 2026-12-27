import { useRef, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import type { Understanding } from "@/lib/types";
import { C, R, S } from "@/lib/theme";
import { Card, ErrorView, Loading, s as ui } from "@/components/ui";
import { RichText, Segs } from "@/components/RichText";

/** « Comprendre la Bible » : du dessein global de Dieu jusqu'à la fiche de chaque livre. */
export default function UnderstandingScreen() {
  const q = useQuery({ queryKey: ["understanding"], queryFn: () => api<Understanding>("/understanding") });
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const base = useRef(0);
  const y = useRef<Record<string, number>>({});
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data;
  const anchor = (k: string) => ({ onLayout: (e: { nativeEvent: { layout: { y: number } } }) => { y.current[k] = e.nativeEvent.layout.y; } });
  const to = (k: string) => scroll.current?.scrollTo({ y: base.current + (y.current[k] ?? 0) - S.md });
  const go: Record<string, () => void> = {
    "01": () => to("bible"), "02": () => to("testaments"),
    "03": () => to("groupes"), "04": () => to("groupes"),
    "05": () => router.push("/bible"), "06": () => router.push("/recherche"), "07": () => router.push("/meditation"),
  };

  return (
    <ScrollView ref={scroll} style={{ flex: 1, backgroundColor: C.mist }} contentContainerStyle={{ paddingBottom: 120 }}>
      <View style={st.hero}>
        <Text style={st.kicker}>MÉTHODE D&apos;ENSEIGNEMENT BIBLIQUE</Text>
        <Text style={st.title}>{d.module.title}</Text>
        <Text style={st.sub}>{d.module.subtitle}</Text>
        <Text style={st.verse}>« {d.module.verse.text} » — {d.module.verse.ref}</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm, padding: S.lg }}>
        {d.levels.map((l) => (
          <Pressable key={l.n} onPress={go[l.n]} style={st.level} accessibilityRole="button" accessibilityLabel={`Niveau ${l.n} : ${l.title}`}>
            <Text style={st.levelN}>{l.n}</Text>
            <Text style={st.levelTitle}>{l.title}</Text>
            <Text style={ui.small}>{l.text}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={{ paddingHorizontal: S.lg, gap: S.xl }} onLayout={(e) => { base.current = e.nativeEvent.layout.y; }}>
        {d.bible && (
          <View {...anchor("bible")}>
            <Text style={st.levelTag}>NIVEAU 01</Text>
            <Text style={ui.h2}>{d.bible.title} — {d.bible.subtitle}</Text>
            <Card style={{ marginTop: S.md }}>
              <RichText blocks={d.bible.summary} />
              {d.bible.conclusion ? <Text style={[ui.p, { fontWeight: "700", color: C.deep, marginTop: S.md }]}>{d.bible.conclusion}</Text> : null}
              {d.bible.refs.length > 0 && <Segs style={[ui.small, { marginTop: S.md }]} segs={[{ text: "Pour comprendre cette vision : " }, ...d.bible.refs.flatMap((r, i) => (i ? [{ text: ", " }, r] : [r]))]} />}
            </Card>
            <Card>
              <Text style={[ui.p, { fontWeight: "700", color: C.deep, marginBottom: S.sm }]}>Les axes de lecture</Text>
              {d.bible.axes.map((a) => (
                <View key={a.name} style={st.axis}>
                  <Text style={ui.p}><Text style={{ fontWeight: "700", color: C.blue }}>{a.name}</Text> — {a.message}</Text>
                  {a.development.length > 0 && <View style={{ marginTop: 4 }}><RichText blocks={a.development} style={{ fontSize: 14 }} /></View>}
                </View>
              ))}
            </Card>
          </View>
        )}

        {d.testaments.length > 0 && (
          <View {...anchor("testaments")}>
            <Text style={st.levelTag}>NIVEAU 02</Text>
            <Text style={ui.h2}>Les deux Testaments</Text>
            {d.testaments.map((t) => (
              <Card key={t.key} style={{ marginTop: S.md }}>
                <Text style={ui.small}>{t.label}</Text>
                <Text style={[ui.h2, { fontSize: 18 }]}>{t.title} <Text style={{ color: C.violet, fontWeight: "600" }}>· {t.subtitle}</Text></Text>
                <Text style={[ui.p, { marginTop: 4 }]}>{t.summary}</Text>
                <View style={st.chips}>{t.principles.map((p) => <Text key={p} style={st.chip}>{p}</Text>)}</View>
              </Card>
            ))}
            {d.bible?.testamentsNote ? <Text style={st.note}>{d.bible.testamentsNote}</Text> : null}
          </View>
        )}

        <View {...anchor("groupes")}>
          <Text style={st.levelTag}>NIVEAUX 03 ET 04</Text>
          <Text style={ui.h2}>Les groupes de livres et les 66 fiches</Text>
          <Text style={[ui.small, { marginTop: 4 }]}>Les livres en couleur ont déjà leur fiche.</Text>
          {d.groups.map((g) => (
            <Card key={g.key} style={{ marginTop: S.md, borderTopWidth: 4, borderTopColor: g.color }}>
              <Pressable onPress={() => router.push(`/comprendre/groupe/${g.key}` as Href)} accessibilityRole="button">
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
                  <Text style={{ fontSize: 17, fontWeight: "800", color: g.color }}>{g.name}</Text>
                  <Text style={ui.small}>{g.count} livre{g.count > 1 ? "s" : ""}</Text>
                </View>
                {g.dimension ? <Text style={[ui.p, { marginTop: 2 }]}>{g.dimension}</Text> : null}
              </Pressable>
              <View style={st.chips}>
                {g.books.map((b) => (
                  <Pressable key={b.osis} onPress={() => router.push(`/comprendre/livre/${b.osis}` as Href)} accessibilityLabel={`${b.name}${b.hasSheet ? ", fiche disponible" : ""}`}
                    style={[st.book, b.hasSheet ? { backgroundColor: g.color, borderColor: g.color } : { borderColor: `${g.color}66` }]}>
                    <Text style={{ color: b.hasSheet ? C.white : g.color, fontWeight: "700", fontSize: 12 }}>{b.name}</Text>
                  </Pressable>
                ))}
              </View>
            </Card>
          ))}
        </View>

        <View>
          <Text style={ui.h2}>Lire, approfondir, appliquer</Text>
          {([["05", "book-outline", "Les chapitres et passages", "Ouvrir la Bible", "/bible"], ["06", "search-outline", "Les versets et les mots", "Rechercher", "/recherche"],
            ["07", "leaf-outline", "L'application personnelle", "Méditer", "/meditation"]] as const).map(([n, icon, t, cta, href]) => (
            <Card key={n} onPress={() => router.push(href)} label={t} style={{ marginTop: S.md, flexDirection: "row", alignItems: "center", gap: S.md }}>
              <Ionicons name={icon} size={24} color={C.sky} />
              <View style={{ flex: 1 }}><Text style={st.levelTag}>NIVEAU {n}</Text><Text style={{ fontWeight: "700", color: C.deep, fontSize: 15 }}>{t}</Text></View>
              <Text style={{ color: C.blue, fontWeight: "700" }}>{cta}</Text>
            </Card>
          ))}
        </View>

        {d.themes.length > 0 && (
          <View>
            <Text style={ui.h2}>Lecture par principes spirituels</Text>
            <Text style={[ui.small, { marginTop: 4 }]}>Suivre un principe de la Genèse à l&apos;Apocalypse, selon la saison que l&apos;on traverse.</Text>
            {d.themes.map((t) => (
              <Card key={t.key} style={{ marginTop: S.md }}>
                <Text style={{ fontWeight: "800", color: C.deep, fontSize: 15 }}>{t.title}</Text>
                {t.summary.length > 0 && <RichText blocks={t.summary} style={{ fontSize: 14 }} />}
                <View style={st.chips}>
                  {t.items.map((it) => it.osis
                    ? <Pressable key={it.label} onPress={() => router.push(`/comprendre/livre/${it.osis}` as Href)} style={[st.book, { borderColor: C.line }]}><Text style={{ color: C.blue, fontWeight: "600", fontSize: 12 }}>{it.label}</Text></Pressable>
                    : <Text key={it.label} style={[st.chip, { backgroundColor: C.mist }]}>{it.label}</Text>)}
                </View>
              </Card>
            ))}
          </View>
        )}

        {d.charter && (
          <Card onPress={() => router.push("/comprendre/charte" as Href)} label={d.charter.title}>
            <Text style={{ fontWeight: "800", color: C.deep, fontSize: 16 }}>{d.charter.title}</Text>
            <Text style={[ui.p, { marginTop: 4 }]}>Les fondements, et les quatre distinctions : ce que le texte dit, ce qu&apos;il signifie, ce que nous pouvons en déduire, ce que nous devons en faire.</Text>
            <Text style={{ color: C.blue, fontWeight: "700", marginTop: S.sm }}>Lire la charte →</Text>
          </Card>
        )}
        {d.bible && d.bible.founding.length > 0 && (
          <View style={st.founding}>
            <Text style={{ fontWeight: "700", color: C.deep, marginBottom: S.sm }}>Le verset fondateur — {d.module.verse.ref}</Text>
            <RichText blocks={d.bible.founding} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.deep, padding: S.lg, paddingTop: S.xl },
  kicker: { color: C.gold, fontWeight: "700", fontSize: 11, letterSpacing: 1 },
  title: { color: C.white, fontSize: 26, fontWeight: "800", marginTop: 4 },
  sub: { color: "#C8D3EC", fontSize: 16, marginTop: 4 },
  verse: { color: C.white, fontStyle: "italic", marginTop: S.md, borderLeftWidth: 3, borderLeftColor: C.gold, paddingLeft: S.md, lineHeight: 22 },
  level: { width: 140, backgroundColor: C.white, borderRadius: R.md, padding: S.md, borderWidth: 1, borderColor: C.line },
  levelN: { fontSize: 22, fontWeight: "800", color: C.blue },
  levelTitle: { fontWeight: "700", color: C.deep, marginVertical: 2 },
  levelTag: { color: C.gold, fontWeight: "800", fontSize: 11, letterSpacing: 0.5, marginBottom: 2 },
  axis: { paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: S.md },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 4, fontSize: 12, color: C.ink, overflow: "hidden" },
  book: { borderWidth: 1, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 5 },
  note: { marginTop: S.md, backgroundColor: C.warnBg, color: C.warn, padding: S.md, borderRadius: R.md, lineHeight: 20 },
  founding: { backgroundColor: C.white, borderRadius: R.md, padding: S.lg },
});
