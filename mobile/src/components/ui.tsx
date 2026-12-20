import { useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from "react-native";
import { Link, type Href } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { C, R, S } from "@/lib/theme";

export function Screen({ children, onRefresh, padded = true }: { children: ReactNode; onRefresh?: () => Promise<unknown>; padded?: boolean }) {
  const [refreshing, setRefreshing] = useState(false);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.mist }}
      contentContainerStyle={[padded && { padding: S.lg }, { paddingBottom: S.xxl * 2 }]}
      refreshControl={onRefresh ? (
        <RefreshControl refreshing={refreshing} tintColor={C.blue} colors={[C.blue]}
          onRefresh={async () => { setRefreshing(true); await onRefresh().catch(() => {}); setRefreshing(false); }} />
      ) : undefined}>
      {children}
    </ScrollView>
  );
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={s.h1} accessibilityRole="header">{children}</Text>;
}

export function Section({ title, href, children, style }: { title: string; href?: Href; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: S.xl }, style]}>
      <View style={s.sectionHead}>
        <Text style={s.h2} accessibilityRole="header">{title}</Text>
        {href && <Link href={href} style={s.more}>Voir tout</Link>}
      </View>
      {children}
    </View>
  );
}

export function Card({ children, style, onPress, label }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) {
  if (!onPress) return <View style={[s.card, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [s.card, style, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  );
}

export function Chip({ label, active, onPress, tone }: { label: string; active?: boolean; onPress?: () => void; tone?: "gold" | "ok" | "warn" }) {
  const bg = active ? C.blue : tone === "gold" ? "#FBF3DF" : tone === "ok" ? C.okBg : tone === "warn" ? C.warnBg : C.white;
  const fg = active ? C.white : tone === "ok" ? C.ok : tone === "warn" ? C.warn : C.ink;
  const body = <Text style={[s.chip, { backgroundColor: bg, color: fg, borderColor: active ? C.blue : C.line }]}>{label}</Text>;
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }} hitSlop={6}>{body}</Pressable> : body;
}

export function Button({ title, onPress, variant = "primary", icon, disabled, loading, style }: {
  title: string; onPress: () => void; variant?: "primary" | "gold" | "ghost" | "danger"; icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const bg = { primary: C.blue, gold: C.gold, ghost: C.white, danger: C.dangerBg }[variant];
  const fg = { primary: C.white, gold: C.deep, ghost: C.blue, danger: C.danger }[variant];
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button" accessibilityState={{ disabled: disabled || loading }}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: variant === "ghost" ? C.line : bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={[s.btnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, error, hint, ...props }: TextInputProps & { label: string; error?: string; hint?: string }) {
  return (
    <View style={{ marginBottom: S.md }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#9AA3B5" accessibilityLabel={label} {...props}
        style={[s.input, props.multiline && { minHeight: 110, textAlignVertical: "top" }, error && { borderColor: C.danger }, props.style]} />
      {hint && !error && <Text style={s.hint}>{hint}</Text>}
      {error && <Text style={s.error}>{error}</Text>}
    </View>
  );
}

export function Loading() {
  return <View style={s.center}><ActivityIndicator size="large" color={C.blue} /></View>;
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <View style={s.center}>
      <Ionicons name="cloud-offline-outline" size={40} color={C.muted} />
      <Text style={[s.p, { textAlign: "center", marginTop: S.sm }]}>{(error as Error)?.message ?? "Une erreur est survenue."}</Text>
      {onRetry && <Button title="Réessayer" variant="ghost" onPress={onRetry} style={{ marginTop: S.md }} />}
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return <Text style={[s.p, { textAlign: "center", padding: S.xl, color: C.muted }]}>{text}</Text>;
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "ok" | "warn" | "danger" }) {
  const [bg, fg] = { info: [C.mist, C.ink], ok: [C.okBg, C.ok], warn: [C.warnBg, C.warn], danger: [C.dangerBg, C.danger] }[tone];
  return <View style={[s.notice, { backgroundColor: bg }]}><Text style={{ color: fg, fontSize: 14, lineHeight: 20 }}>{children}</Text></View>;
}

export const s = StyleSheet.create({
  h1: { fontSize: 26, fontWeight: "800", color: C.deep, marginBottom: S.sm },
  h2: { fontSize: 19, fontWeight: "700", color: C.deep },
  h3: { fontSize: 16, fontWeight: "700", color: C.ink },
  p: { fontSize: 15, lineHeight: 23, color: C.ink },
  small: { fontSize: 13, color: C.muted },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: S.md },
  more: { color: C.sky, fontWeight: "600", fontSize: 14 },
  card: { backgroundColor: C.white, borderRadius: R.md, padding: S.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, marginBottom: S.md },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: R.pill, overflow: "hidden", fontSize: 13, fontWeight: "600", borderWidth: 1 },
  btn: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 18, minHeight: 46, borderRadius: R.pill, borderWidth: 1 },
  btnText: { fontSize: 15, fontWeight: "700" },
  label: { fontSize: 14, fontWeight: "600", color: C.ink, marginBottom: 6 },
  input: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: R.sm + 2, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: C.ink },
  hint: { fontSize: 12, color: C.muted, marginTop: 4 },
  error: { fontSize: 12, color: C.danger, marginTop: 4 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: S.xl, minHeight: 240 },
  notice: { borderRadius: R.sm + 2, padding: S.md, marginVertical: S.sm },
  scripture: { fontFamily: "serif", fontSize: 17, lineHeight: 27, color: C.ink },
});
