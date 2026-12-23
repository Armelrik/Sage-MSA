import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import type { BookCard } from "@/lib/types";
import { C, R } from "@/lib/theme";

/** Couverture d'un livre Sophos, ou couverture composée s'il n'y en a pas. */
export function BookCover({ book, style, large }: { book: Pick<BookCard, "title" | "cover" | "author">; style?: StyleProp<ViewStyle>; large?: boolean }) {
  return (
    <View style={[st.box, style]}>
      {book.cover ? (
        <Image source={{ uri: book.cover }} style={StyleSheet.absoluteFill} contentFit="cover" alt={`Couverture : ${book.title}`} transition={200} />
      ) : (
        <View style={st.fallback}>
          <Text style={st.brand}>SOPHOS</Text>
          <Text style={[st.title, large && { fontSize: 22 }]} numberOfLines={5}>{book.title}</Text>
          <Text style={st.author} numberOfLines={2}>{book.author}</Text>
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  box: { aspectRatio: 2 / 3, borderRadius: R.sm, overflow: "hidden", backgroundColor: C.deep, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  fallback: { flex: 1, padding: 12, justifyContent: "space-between", backgroundColor: "#2a1f5c" },
  brand: { color: C.gold, fontSize: 10, fontWeight: "700", letterSpacing: 2.5 },
  title: { color: C.white, fontFamily: "serif", fontSize: 16, fontWeight: "700" },
  author: { color: "#C8D3EC", fontSize: 11 },
});
