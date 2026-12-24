import { useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Prayer } from "@/lib/types";
import { C, R, S } from "@/lib/theme";
import { Button, Card, Chip, s as ui } from "@/components/ui";

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return m <= 1 ? "à l'instant" : `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  return d < 30 ? `il y a ${d} j` : new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
};

const ask = (title: string, msg: string, ok: string, run: () => void, destructive = false) =>
  Platform.OS === "web" ? (confirm(`${title}\n${msg}`) && run()) : Alert.alert(title, msg, [{ text: "Annuler", style: "cancel" }, { text: ok, style: destructive ? "destructive" : "default", onPress: run }]);

/** Un sujet de prière : « Je prie pour toi », signalement, exaucement. */
export function PrayerItem({ p, link = true }: { p: Prayer; link?: boolean }) {
  const qc = useQueryClient();
  const [count, setCount] = useState(p.prayerCount);
  const [prayed, setPrayed] = useState(p.prayedToday);
  const [reported, setReported] = useState(p.reportedByMe);
  const [answering, setAnswering] = useState(false);
  const [note, setNote] = useState("");
  const invalidate = () => qc.invalidateQueries({ queryKey: ["prayers"] });

  const pray = useMutation({
    mutationFn: () => api<{ prayerCount: number }>(`/prayers/${p.id}/pray`, { method: "POST" }),
    onMutate: () => { setPrayed(true); setCount((n) => n + 1); },
    onSuccess: (r) => setCount(r.prayerCount),
    onError: () => { setPrayed(false); setCount((n) => n - 1); },
  });
  const report = useMutation({ mutationFn: () => api(`/prayers/${p.id}/report`, { body: { reason: "" } }), onSuccess: () => setReported(true) });
  const answer = useMutation({ mutationFn: () => api(`/prayers/${p.id}/answer`, { body: { note } }), onSuccess: () => { setAnswering(false); invalidate(); qc.invalidateQueries({ queryKey: ["prayer", p.id] }); } });
  const remove = useMutation({ mutationFn: () => api(`/prayers/${p.id}`, { method: "DELETE" }), onSuccess: () => { invalidate(); if (!link) router.back(); } });

  return (
    <Card style={p.answeredAt ? { borderWidth: 1, borderColor: "#A7E3C4" } : undefined} onPress={link ? () => router.push(`/priere/${p.id}`) : undefined}>
      <View style={st.head}>
        <Text style={st.author} numberOfLines={1}>{p.authorName}</Text>
        <Text style={ui.small}>{p.church ? `${p.church} · ` : ""}{ago(p.createdAt)}</Text>
        <View style={{ marginLeft: "auto" }}><Chip label={p.categoryLabel} /></View>
      </View>
      {p.status === "masque" && <Text style={st.hidden}>Masqué en attente de vérification par le comité.</Text>}
      <Text style={[ui.p, { marginTop: S.sm }]} numberOfLines={link ? 6 : undefined}>{p.body}</Text>
      {p.answeredAt && (
        <View style={st.answer}>
          <Text style={{ color: C.ok, fontWeight: "700" }}>✓ Prière exaucée — gloire à Dieu !</Text>
          {p.answerNote ? <Text style={{ color: C.ok, marginTop: 4 }}>{p.answerNote}</Text> : null}
        </View>
      )}
      <View style={st.actions}>
        <Pressable disabled={prayed || p.mine || pray.isPending} onPress={() => pray.mutate()} accessibilityRole="button"
          style={[st.pray, (prayed || p.mine) && st.prayed]}>
          <Ionicons name={prayed ? "heart" : "hand-left-outline"} size={16} color={C.deep} />
          <Text style={st.prayText}>{p.mine ? "Votre sujet" : prayed ? "Vous priez" : "Je prie pour toi"}</Text>
        </Pressable>
        <Text style={ui.small}>{count === 0 ? "Soyez le premier" : `${count} prière${count > 1 ? "s" : ""}`}</Text>
        <View style={{ marginLeft: "auto", flexDirection: "row", gap: S.md }}>
          {p.mine && !p.answeredAt && <Pressable onPress={() => setAnswering((v) => !v)} hitSlop={8} accessibilityLabel="Prière exaucée"><Ionicons name="checkmark-circle-outline" size={20} color={C.ok} /></Pressable>}
          {p.mine && <Pressable onPress={() => ask("Supprimer ce sujet ?", "Il ne sera plus visible.", "Supprimer", () => remove.mutate(), true)} hitSlop={8} accessibilityLabel="Supprimer"><Ionicons name="trash-outline" size={19} color={C.muted} /></Pressable>}
          {!p.mine && (reported ? <Text style={ui.small}>Signalé</Text> :
            <Pressable onPress={() => ask("Signaler ce sujet ?", "Le comité MSA l'examinera. Après 3 signalements, il est masqué.", "Signaler", () => report.mutate())} hitSlop={8} accessibilityLabel="Signaler">
              <Ionicons name="flag-outline" size={18} color={C.muted} />
            </Pressable>)}
        </View>
      </View>
      {answering && (
        <View style={{ marginTop: S.md }}>
          <TextInput value={note} onChangeText={setNote} multiline maxLength={1000} placeholder="Racontez en quelques mots comment Dieu a répondu (facultatif)" style={st.input} placeholderTextColor={C.muted} />
          <Button title="Marquer comme exaucée" onPress={() => answer.mutate()} loading={answer.isPending} style={{ marginTop: S.sm }} />
        </View>
      )}
    </Card>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: S.sm, flexWrap: "wrap" },
  author: { fontWeight: "700", color: C.deep, maxWidth: "45%" },
  hidden: { backgroundColor: C.warnBg, color: C.warn, padding: S.sm, borderRadius: R.sm, marginTop: S.sm, fontSize: 12 },
  answer: { backgroundColor: C.okBg, borderRadius: R.md, padding: S.md, marginTop: S.md },
  actions: { flexDirection: "row", alignItems: "center", gap: S.md, marginTop: S.md },
  pray: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: C.gold, borderRadius: R.pill, paddingHorizontal: S.md, paddingVertical: 8 },
  prayed: { backgroundColor: "rgba(217,165,44,0.25)" },
  prayText: { color: C.deep, fontWeight: "700", fontSize: 13 },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: S.md, minHeight: 70, backgroundColor: C.white, color: C.ink, textAlignVertical: "top" },
});
