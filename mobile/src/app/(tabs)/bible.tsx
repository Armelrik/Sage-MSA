import { useEffect, useRef, useState } from "react";
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import type { Chapter } from "@/lib/types";
import { useMeta } from "@/lib/useMeta";
import { getJSON, setJSON } from "@/lib/storage";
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
        <Pressable style={st.icon} onPress={() => setPicker("search")} accessibilityLabel="Rechercher dans la Bible"><Ionicons name="search" size={20} color={C.blue} /></Pressable>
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
              <View style={st.nav}>
                <Pressable onPress={prev} style={st.navBtn} accessibilityLabel="Chapitre précédent"><Ionicons name="chevron-back" size={20} color={C.blue} /><Text style={st.barText}>Précédent</Text></Pressable>
                <Pressable onPress={next} style={st.navBtn} accessibilityLabel="Chapitre suivant"><Text style={st.barText}>Suivant</Text><Ionicons name="chevron-forward" size={20} color={C.blue} /></Pressable>
              </View>
              {q.data.testimonies.length > 0 && <Section title="Témoignages liés à ce chapitre">{q.data.testimonies.map((t) => <TestimonyItem key={t.id} t={t} />)}</Section>}
              {q.data.clips.length > 0 && <Section title="Prédications sur ce chapitre">{q.data.clips.map((c) => <ClipItem key={c.id} c={c} wide />)}</Section>}
            </View>
          }
        />
      )}

      <BookPicker visible={picker === "book"} books={books} current={pos} onClose={() => setPicker(null)}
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

function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <View style={[st.sheetHead, { paddingTop: Math.max(insets.top, S.lg) }]}>
        <Text style={ui.h2}>{title}</Text>
        <Pressable onPress={onClose} accessibilityLabel="Fermer" hitSlop={10}><Ionicons name="close" size={26} color={C.ink} /></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: S.lg, paddingBottom: insets.bottom + S.xl }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    </Modal>
  );
}

function BookPicker({ visible, books, current, onClose, onPick }: {
  visible: boolean; books: { osis: string; name: string; chapters: number; testament: string }[]; current: Pos; onClose: () => void; onPick: (book: string, chapter: number) => void;
}) {
  const [open, setOpen] = useState<string | null>(current.book);
  useEffect(() => { if (visible) setOpen(current.book); }, [visible, current.book]);
  return (
    <Sheet visible={visible} title="Livres" onClose={onClose}>
      {(["AT", "NT"] as const).map((t) => (
        <View key={t} style={{ marginBottom: S.lg }}>
          <Text style={[ui.small, { fontWeight: "700", marginBottom: S.sm }]}>{t === "AT" ? "ANCIEN TESTAMENT" : "NOUVEAU TESTAMENT"}</Text>
          {books.filter((b) => b.testament === t).map((b) => (
            <View key={b.osis}>
              <Pressable style={st.row} onPress={() => setOpen(open === b.osis ? null : b.osis)} accessibilityState={{ expanded: open === b.osis }}>
                <Text style={[ui.p, b.osis === current.book && { fontWeight: "700", color: C.blue }]}>{b.name}</Text>
                <Ionicons name={open === b.osis ? "chevron-up" : "chevron-down"} size={18} color={C.muted} />
              </Pressable>
              {open === b.osis && (
                <View style={st.grid}>
                  {Array.from({ length: b.chapters }, (_, i) => i + 1).map((c) => (
                    <Pressable key={c} onPress={() => onPick(b.osis, c)} accessibilityLabel={`${b.name} chapitre ${c}`}
                      style={[st.cell, b.osis === current.book && c === current.chapter && { backgroundColor: C.blue }]}>
                      <Text style={{ color: b.osis === current.book && c === current.chapter ? C.white : C.ink, fontWeight: "600" }}>{c}</Text>
                    </Pressable>
                  ))}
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
  result: { paddingVertical: S.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line },
});
