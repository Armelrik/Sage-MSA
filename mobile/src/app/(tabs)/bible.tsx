import { useEffect, useRef, useState } from "react";
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import type { Chapter } from "@/lib/types";
import { useMeta } from "@/lib/useMeta";
import { getJSON, setJSON } from "@/lib/storage";
import { readColor, readIn, useReads, type ReadMap } from "@/lib/reads";
import { C, R, S } from "@/lib/theme";
import { Chip, Empty, ErrorView, Loading, Notice, Section, s as ui } from "@/components/ui";
import { ClipItem, TestimonyItem } from "@/components/cards";

type Pos = { version: string; book: string; chapter: number };
const KEY = "sage-msa.bible-position";

export default function BibleScreen() {
  const params = useLocalSearchParams<{ book?: string; chapter?: string; verse?: string }>();
  const meta = useMeta();
  const [pos, setPos] = useState<Pos | null>(null);
  const [picker, setPicker] = useState<"book" | "version" | "search" | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const listRef = useRef<FlatList>(null);
  const reads = useReads();

  // Dernière position lue ; un lien vers un verset (arrivé entre-temps) reste prioritaire.
  useEffect(() => {
    getJSON<Pos>(KEY, { version: "lsg", book: "John", chapter: 3 }).then((saved) => setPos((p) => (p ? { ...p, version: saved.version } : saved)));
  }, []);
  // Arrivée depuis un verset (témoignage, vidéo, recherche)
  useEffect(() => {
    if (params.book && params.chapter) {
      setPos((p) => ({ version: p?.version ?? "lsg", book: params.book!, chapter: Number(params.chapter) }));
      setTarget(params.verse ? Number(params.verse) : null);
    }
  }, [params.book, params.chapter, params.verse]);
  useEffect(() => { if (pos) setJSON(KEY, pos); }, [pos]);

  const q = useQuery({
    queryKey: ["chapter", pos?.version, pos?.book, pos?.chapter],
    queryFn: () => api<Chapter>(`/bible/${pos!.version}/${pos!.book}/${pos!.chapter}`),
    enabled: !!pos, staleTime: Infinity,
  });

  useEffect(() => {
    if (target && q.data) {
      const i = q.data.verses.findIndex((v) => v.verse === target);
      if (i > 0) setTimeout(() => listRef.current?.scrollToIndex({ index: i, viewPosition: 0.2, animated: true }), 300);
    }
  }, [target, q.data]);

  if (!pos || meta.isPending) return <Loading />;
  const book = meta.data?.books.find((b) => b.osis === pos.book);
  const version = meta.data?.versions.find((v) => v.code === pos.version);
  const go = (chapter: number) => { setTarget(null); setPos({ ...pos, chapter }); listRef.current?.scrollToOffset({ offset: 0, animated: false }); };
  const books = meta.data?.books ?? [];
  const bi = books.findIndex((b) => b.osis === pos.book);
  const prev = () => (pos.chapter > 1 ? go(pos.chapter - 1) : bi > 0 && setPos({ ...pos, book: books[bi - 1].osis, chapter: books[bi - 1].chapters }));
  const next = () => (book && pos.chapter < book.chapters ? go(pos.chapter + 1) : bi < books.length - 1 && setPos({ ...pos, book: books[bi + 1].osis, chapter: 1 }));

  return (
    <View style={{ flex: 1, backgroundColor: C.white }}>
      <View style={st.bar}>
        <Pressable style={st.barBtn} onPress={() => setPicker("book")} accessibilityLabel="Choisir le livre et le chapitre">
          <Text style={st.barText}>{book?.name ?? pos.book} {pos.chapter}</Text>
          <Ionicons name="chevron-down" size={16} color={C.blue} />
        </Pressable>
        <Pressable style={st.barBtn} onPress={() => setPicker("version")} accessibilityLabel="Choisir la version">
          <Text style={st.barText}>{version?.short ?? pos.version.toUpperCase()}</Text>
          <Ionicons name="chevron-down" size={16} color={C.blue} />
        </Pressable>
        <Pressable style={st.icon} onPress={() => router.push("/comprendre" as Href)} accessibilityLabel="Comprendre la Bible"><Ionicons name="school-outline" size={21} color={C.blue} /></Pressable>
        <Pressable style={[st.icon, { marginLeft: 0 }]} onPress={() => setPicker("search")} accessibilityLabel="Rechercher dans la Bible"><Ionicons name="search" size={20} color={C.blue} /></Pressable>
      </View>
      {q.isPending ? <Loading /> : q.isError ? <ErrorView error={q.error} onRetry={() => q.refetch()} /> : (
        <FlatList
          ref={listRef}
          data={q.data.verses}
          keyExtractor={(v) => String(v.verse)}
          contentContainerStyle={{ padding: S.lg, paddingBottom: 100 }}
          onScrollToIndexFailed={(e) => setTimeout(() => listRef.current?.scrollToIndex({ index: e.index, animated: true }), 400)}
          ListHeaderComponent={<Text style={st.chapterTitle}>{q.data.book.name} {q.data.chapter}</Text>}
          renderItem={({ item }) => (
            <Text style={[ui.scripture, st.verse, item.verse === target && st.target]}>
              <Text style={st.num}>{item.verse} </Text>{item.text}
            </Text>
          )}
          ListEmptyComponent={<Empty text="Ce chapitre n'est pas encore disponible dans cette version." />}
          ListFooterComponent={
            <View>
              {!q.data.complete && q.data.verses.length > 0 && <Notice tone="warn">Extrait : le texte complet de ce chapitre n&apos;est pas encore importé pour cette version.</Notice>}
              <ReadButton version={pos.version} short={version?.short ?? pos.version.toUpperCase()} done={!!reads.map[pos.version]?.[pos.book]?.includes(pos.chapter)}
                synced={reads.synced} onPress={(read) => reads.mark(pos.version, pos.book, pos.chapter, read)} />
              <View style={st.nav}>
                <Pressable onPress={prev} style={st.navBtn} accessibilityLabel="Chapitre précédent"><Ionicons name="chevron-back" size={20} color={C.blue} /><Text style={st.barText}>Précédent</Text></Pressable>
                <Pressable onPress={next} style={st.navBtn} accessibilityLabel="Chapitre suivant"><Text style={st.barText}>Suivant</Text><Ionicons name="chevron-forward" size={20} color={C.blue} /></Pressable>
              </View>
              <Pressable onPress={() => router.push(`/comprendre/livre/${pos.book}` as Href)} style={st.understand} accessibilityRole="button">
                <Ionicons name="school-outline" size={22} color={C.violet} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "700", color: C.deep }}>Comprendre {q.data.book.name}</Text>
                  <Text style={ui.small}>Situer ce chapitre dans le livre et dans l&apos;ensemble des Écritures.</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={C.muted} />
              </Pressable>
              {q.data.testimonies.length > 0 && <Section title="Témoignages liés à ce chapitre">{q.data.testimonies.map((t) => <TestimonyItem key={t.id} t={t} />)}</Section>}
              {q.data.clips.length > 0 && <Section title="Prédications sur ce chapitre">{q.data.clips.map((c) => <ClipItem key={c.id} c={c} wide />)}</Section>}
            </View>
          }
        />
      )}

      <BookPicker visible={picker === "book"} books={books} current={pos} map={reads.map} versions={meta.data?.versions ?? []} onClose={() => setPicker(null)}
        onPick={(b, c) => { setPicker(null); setTarget(null); setPos({ ...pos, book: b, chapter: c }); }} />
      <Sheet visible={picker === "version"} title="Version" onClose={() => setPicker(null)}>
        {meta.data?.versions.map((v) => (
          <Pressable key={v.code} style={st.row} onPress={() => { setPicker(null); setPos({ ...pos, version: v.code }); }}>
            <Text style={[ui.p, v.code === pos.version && { fontWeight: "700", color: C.blue }]}>{v.name}</Text>
            {v.code === pos.version && <Ionicons name="checkmark" size={20} color={C.blue} />}
          </Pressable>
        ))}
      </Sheet>
      <SearchSheet visible={picker === "search"} version={pos.version} onClose={() => setPicker(null)}
        onPick={(b, c, v) => { setPicker(null); setPos({ ...pos, book: b, chapter: c }); setTarget(v); }} />
    </View>
  );
}

function Sheet({ visible, title, onClose, children, scrollRef }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode; scrollRef?: React.RefObject<React.ComponentRef<typeof ScrollView> | null> }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <View style={[st.sheetHead, { paddingTop: Math.max(insets.top, S.lg) }]}>
        <Text style={ui.h2}>{title}</Text>
        <Pressable onPress={onClose} accessibilityLabel="Fermer" hitSlop={10}><Ionicons name="close" size={26} color={C.ink} /></Pressable>
      </View>
      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: S.lg, paddingBottom: insets.bottom + S.xl }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    </Modal>
  );
}

function ReadButton({ version, short, done, synced, onPress }: { version: string; short: string; done: boolean; synced: boolean; onPress: (read: boolean) => void }) {
  const color = readColor(version);
  return (
    <View style={{ marginTop: S.xl, alignItems: "center" }}>
      <Pressable onPress={() => onPress(!done)} accessibilityRole="button" accessibilityState={{ checked: done }}
        style={[st.readBtn, done ? { backgroundColor: color } : { borderWidth: 2, borderColor: color }]}>
        <Ionicons name={done ? "checkmark-circle" : "checkmark-circle-outline"} size={20} color={done ? C.white : color} />
        <Text style={{ color: done ? C.white : color, fontWeight: "700", fontSize: 15 }}>{done ? `Lu en ${short}` : "J'ai lu ce chapitre"}</Text>
      </Pressable>
      <Text style={[ui.small, { textAlign: "center", marginTop: 6 }]}>
        {done ? "Touchez à nouveau pour retirer la marque." : "Il apparaîtra en couleur dans la liste des chapitres."}
        {!synced ? " Gardé sur ce téléphone." : ""}
      </Text>
    </View>
  );
}

function BookPicker({ visible, books, current, map, versions, onClose, onPick }: {
  visible: boolean; books: { osis: string; name: string; chapters: number; testament: string }[]; current: Pos; map: ReadMap;
  versions: { code: string; short: string }[]; onClose: () => void; onPick: (book: string, chapter: number) => void;
}) {
  const color = readColor(current.version);
  const used = versions.filter((v) => v.code === current.version || Object.keys(map[v.code] ?? {}).length > 0);
  const [open, setOpen] = useState<string | null>(current.book);
  useEffect(() => { if (visible) setOpen(current.book); }, [visible, current.book]);
  // À l'ouverture, la liste se place sur le livre en cours (position mesurée au rendu).
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const sectionY = useRef<Record<string, number>>({});
  const bookY = useRef<number | null>(null);
  const placed = useRef(false);
  useEffect(() => { if (visible) { placed.current = false; bookY.current = null; } }, [visible]);
  const place = () => {
    const t = books.find((b) => b.osis === current.book)?.testament;
    const top = t ? sectionY.current[t] : undefined;
    if (placed.current || top === undefined || bookY.current === null) return;
    placed.current = true;
    scrollRef.current?.scrollTo({ y: Math.max(0, top + bookY.current - S.sm), animated: false });
  };
  return (
    <Sheet visible={visible} title="Livres" onClose={onClose} scrollRef={scrollRef}>
      {Object.keys(map).length > 0 && (
        <View style={st.legend}>
          {used.map((v) => (
            <View key={v.code} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={v.code === current.version ? { width: 12, height: 12, borderRadius: 3, backgroundColor: readColor(v.code) } : { width: 8, height: 8, borderRadius: 4, backgroundColor: readColor(v.code) }} />
              <Text style={ui.small}>Lu en {v.short}{v.code === current.version ? " (version choisie)" : ""}</Text>
            </View>
          ))}
        </View>
      )}
      {(["AT", "NT"] as const).map((t) => (
        <View key={t} style={{ marginBottom: S.lg }} onLayout={(e) => { sectionY.current[t] = e.nativeEvent.layout.y; place(); }}>
          <Text style={[ui.small, { fontWeight: "700", marginBottom: S.sm }]}>{t === "AT" ? "ANCIEN TESTAMENT" : "NOUVEAU TESTAMENT"}</Text>
          {books.filter((b) => b.testament === t).map((b) => (
            <View key={b.osis} onLayout={b.osis === current.book ? (e) => { bookY.current = e.nativeEvent.layout.y; place(); } : undefined}>
              <Pressable style={st.row} onPress={() => setOpen(open === b.osis ? null : b.osis)} accessibilityState={{ expanded: open === b.osis }}>
                <Text style={[ui.p, { flex: 1 }, b.osis === current.book && { fontWeight: "700", color: C.blue }]}>{b.name}</Text>
                {(map[current.version]?.[b.osis]?.length ?? 0) > 0 && (
                  <Text style={[ui.small, { color, fontWeight: "700", marginRight: S.sm }]}>
                    {map[current.version][b.osis].length === b.chapters ? "✓ lu" : `${map[current.version][b.osis].length}/${b.chapters}`}
                  </Text>
                )}
                <Ionicons name={open === b.osis ? "chevron-up" : "chevron-down"} size={18} color={C.muted} />
              </Pressable>
              {open === b.osis && (
                <View style={st.grid}>
                  {Array.from({ length: b.chapters }, (_, i) => i + 1).map((c) => {
                    const inV = readIn(map, b.osis, c);
                    const mine = inV.includes(current.version);
                    const here = b.osis === current.book && c === current.chapter;
                    const label = inV.length ? `, lu en ${inV.map((v) => versions.find((x) => x.code === v)?.short ?? v).join(", ")}` : "";
                    return (
                      <Pressable key={c} onPress={() => onPick(b.osis, c)} accessibilityLabel={`${b.name} chapitre ${c}${label}`}
                        style={[st.cell, mine && { backgroundColor: color }, here && { borderWidth: 2, borderColor: C.deep }]}>
                        <Text style={{ color: mine ? C.white : C.ink, fontWeight: "600" }}>{c}</Text>
                        {inV.some((v) => v !== current.version) && (
                          <View style={st.dots}>
                            {inV.filter((v) => v !== current.version).map((v) => <View key={v} style={[st.dot, { backgroundColor: readColor(v) }]} />)}
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          ))}
        </View>
      ))}
    </Sheet>
  );
}

function SearchSheet({ visible, version, onClose, onPick }: { visible: boolean; version: string; onClose: () => void; onPick: (b: string, c: number, v: number) => void }) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const r = useQuery({
    queryKey: ["bible-search", version, query],
    queryFn: () => api<{ results: { book: string; chapter: number; verse: number; text: string; ref: string }[] }>(`/bible/search?version=${version}&q=${encodeURIComponent(query)}`),
    enabled: query.length >= 2,
  });
  return (
    <Sheet visible={visible} title="Rechercher" onClose={onClose}>
      <TextInput value={text} onChangeText={setText} onSubmitEditing={() => setQuery(text.trim())} returnKeyType="search" autoFocus
        placeholder="Un mot, une expression…" placeholderTextColor="#9AA3B5" style={ui.input} accessibilityLabel="Rechercher dans la Bible" />
      <View style={{ height: S.md }} />
      {r.isFetching ? <Loading /> : r.data?.results.length === 0 ? <Empty text="Aucun verset trouvé." /> : r.data?.results.map((v) => (
        <Pressable key={`${v.book}${v.chapter}${v.verse}`} style={st.result} onPress={() => onPick(v.book, v.chapter, v.verse)}>
          <Text style={{ color: C.sky, fontWeight: "700" }}>{v.ref}</Text>
          <Text style={ui.p} numberOfLines={3}>{v.text}</Text>
        </Pressable>
      ))}
      {!query && <Chip label="Exemples : foi, paix, Jésus guérit" />}
    </Sheet>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: "row", gap: S.sm, padding: S.md, borderBottomWidth: 1, borderColor: C.line, backgroundColor: C.white, alignItems: "center" },
  barBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: C.mist, paddingHorizontal: 14, paddingVertical: 9, borderRadius: R.pill },
  barText: { color: C.blue, fontWeight: "700", fontSize: 15 },
  icon: { marginLeft: "auto", padding: 8 },
  chapterTitle: { fontSize: 24, fontWeight: "800", color: C.deep, marginBottom: S.lg },
  verse: { marginBottom: S.sm, paddingVertical: 2, paddingHorizontal: 4, borderRadius: 6 },
  target: { backgroundColor: "#FBF3DF" },
  num: { color: C.gold, fontWeight: "800", fontSize: 13, fontFamily: undefined },
  nav: { flexDirection: "row", justifyContent: "space-between", marginTop: S.xl },
  navBtn: { flexDirection: "row", alignItems: "center", gap: 4, padding: S.sm },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: S.lg, paddingBottom: S.md, borderBottomWidth: 1, borderColor: C.line },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingVertical: S.md },
  cell: { width: 48, height: 44, borderRadius: R.sm, backgroundColor: C.mist, alignItems: "center", justifyContent: "center" },
  understand: { flexDirection: "row", alignItems: "center", gap: S.md, marginTop: S.xl, padding: S.md, borderRadius: R.md, backgroundColor: C.mist },
  readBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: S.lg, paddingVertical: 12, borderRadius: R.pill },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: S.md, marginBottom: S.lg, padding: S.md, backgroundColor: C.mist, borderRadius: R.md },
  dots: { position: "absolute", bottom: 4, flexDirection: "row", gap: 2 },
  dot: { width: 6, height: 6, borderRadius: 3, borderWidth: 1, borderColor: C.white },
  result: { paddingVertical: S.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line },
});
