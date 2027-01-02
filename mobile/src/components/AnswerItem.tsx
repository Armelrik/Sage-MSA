import { useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { LessonAnswer } from "@/lib/types";
import { C, R, S } from "@/lib/theme";
import { Card, s as ui } from "@/components/ui";

const ask = (title: string, msg: string, ok: string, run: () => void, destructive = false) =>
  Platform.OS === "web" ? (confirm(`${title}\n${msg}`) && run()) : Alert.alert(title, msg, [{ text: "Annuler", style: "cancel" }, { text: ok, style: destructive ? "destructive" : "default", onPress: run }]);
const MEDAL = ["", C.gold, "#B8C0CC", "#A4622C"];

/** Une réponse aux Leçons du culte : vote, signalement, suppression par l'auteur. */
export function AnswerItem({ a, open, podium, onError }: { a: LessonAnswer; open: boolean; podium?: number; onError: (m: string) => void }) {
  const qc = useQueryClient();
  const [count, setCount] = useState(a.voteCount);
  const [voted, setVoted] = useState(a.votedByMe);
  const [reported, setReported] = useState(a.reportedByMe);
  const refresh = () => qc.invalidateQueries({ queryKey: ["lessons"] });

  const vote = useMutation({
    mutationFn: (on: boolean) => api<{ voteCount: number }>(`/lessons/answers/${a.id}/vote`, { method: on ? "POST" : "DELETE" }),
    onMutate: (on) => { setVoted(on); setCount((n) => n + (on ? 1 : -1)); },
    onSuccess: (r) => { setCount(r.voteCount); refresh(); },
    onError: (e, on) => { setVoted(!on); setCount((n) => n - (on ? 1 : -1)); onError(e.message); },
  });
  const report = useMutation({ mutationFn: () => api(`/lessons/answers/${a.id}/report`, { body: { reason: "" } }), onSuccess: () => setReported(true) });
  const remove = useMutation({ mutationFn: () => api(`/lessons/answers/${a.id}`, { method: "DELETE" }), onSuccess: refresh, onError: (e) => onError(e.message) });

  return (
    <Card style={[podium ? { borderWidth: 2, borderColor: "rgba(217,165,44,0.6)" } : null, a.mine ? { backgroundColor: "#EEF2FA" } : null]}>
      <View style={st.head}>
        {podium ? <View style={[st.medal, { backgroundColor: MEDAL[podium] }]}><Ionicons name="medal-outline" size={12} color={C.deep} /><Text style={st.medalText}>{open ? `En tête · ${podium}` : `Retenue · ${podium}${podium === 1 ? "re" : "e"}`}</Text></View> : null}
        <Text style={st.author} numberOfLines={1}>{a.mine ? "Votre réponse" : a.authorName}</Text>
        {a.church ? <Text style={ui.small} numberOfLines={1}>{a.church}</Text> : null}
      </View>
      {a.status === "masque" && <Text style={st.hidden}>Masquée en attente de vérification.</Text>}
      <Text style={[ui.p, { marginTop: S.sm }]}>{a.body}</Text>
      <View style={st.actions}>
        {a.mine ? (
          <View style={st.count}><Ionicons name="thumbs-up-outline" size={15} color={C.muted} /><Text style={ui.small}>{count} vote{count > 1 ? "s" : ""}</Text></View>
        ) : (
          <Pressable disabled={!open || vote.isPending} onPress={() => vote.mutate(!voted)} accessibilityRole="button" accessibilityState={{ selected: voted }}
            style={[st.vote, voted ? st.voted : st.notVoted, !open && { opacity: 0.6 }]}>
            <Ionicons name={voted ? "thumbs-up" : "thumbs-up-outline"} size={16} color={C.deep} />
            <Text style={st.voteText}>{voted ? "Voté" : "M'édifie"} · {count}</Text>
          </Pressable>
        )}
        <View style={{ marginLeft: "auto", flexDirection: "row", gap: S.md }}>
          {a.mine && open && <Pressable onPress={() => ask("Supprimer votre réponse ?", "Ses votes seront perdus.", "Supprimer", () => remove.mutate(), true)} hitSlop={8} accessibilityLabel="Supprimer ma réponse"><Ionicons name="trash-outline" size={19} color={C.muted} /></Pressable>}
          {!a.mine && (reported ? <Text style={ui.small}>Signalée</Text> :
            <Pressable onPress={() => ask("Signaler cette réponse ?", "Après 3 signalements, elle est masquée et examinée par le comité.", "Signaler", () => report.mutate())} hitSlop={8} accessibilityLabel="Signaler">
              <Ionicons name="flag-outline" size={18} color={C.muted} />
            </Pressable>)}
        </View>
      </View>
    </Card>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: S.sm, flexWrap: "wrap" },
  author: { fontWeight: "700", color: C.deep, maxWidth: "55%" },
  medal: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 2 },
  medalText: { fontSize: 11, fontWeight: "700", color: C.deep },
  hidden: { backgroundColor: C.warnBg, color: C.warn, padding: S.sm, borderRadius: R.sm, marginTop: S.sm, fontSize: 12 },
  actions: { flexDirection: "row", alignItems: "center", gap: S.md, marginTop: S.md },
  count: { flexDirection: "row", alignItems: "center", gap: 6 },
  vote: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: R.pill, paddingHorizontal: S.md, paddingVertical: 8 },
  voted: { backgroundColor: C.gold },
  notVoted: { backgroundColor: C.white, borderWidth: 1, borderColor: "rgba(217,165,44,0.7)" },
  voteText: { color: C.deep, fontWeight: "700", fontSize: 13 },
});
