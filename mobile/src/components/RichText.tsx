import { Text, View, type StyleProp, type TextStyle } from "react-native";
import { router } from "expo-router";
import type { Rich, Seg } from "@/lib/types";
import { C, S } from "@/lib/theme";
import { s as ui } from "@/components/ui";

/** Ouvre la Bible sur une référence. */
export const openRef = (r: NonNullable<Seg["ref"]>) =>
  router.push({ pathname: "/bible", params: { book: r.book, chapter: String(r.chapter), verse: String(r.verseStart || 1) } });

/** Ligne de texte dont les références bibliques sont touchables. */
export function Segs({ segs, style }: { segs: Seg[]; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[ui.p, style]}>
      {segs.map((x, i) => x.ref
        ? <Text key={i} style={{ color: C.sky, fontWeight: "700" }} onPress={() => openRef(x.ref!)} accessibilityRole="link">{x.text}</Text>
        : <Text key={i}>{x.text}</Text>)}
    </Text>
  );
}

/** Paragraphes et listes d'une fiche. */
export function RichText({ blocks, style }: { blocks: Rich; style?: StyleProp<TextStyle> }) {
  return (
    <View style={{ gap: S.sm }}>
      {blocks.map((b, i) => b.type === "ul" ? (
        <View key={i} style={{ gap: 4 }}>
          {b.lines.map((l, j) => (
            <View key={j} style={{ flexDirection: "row", gap: 8 }}>
              <Text style={[ui.p, style]}>•</Text>
              <View style={{ flex: 1 }}><Segs segs={l} style={style} /></View>
            </View>
          ))}
        </View>
      ) : (
        <Segs key={i} segs={b.lines.flatMap((l, j) => (j > 0 ? [{ text: "\n" }, ...l] : l))} style={style} />
      ))}
    </View>
  );
}
