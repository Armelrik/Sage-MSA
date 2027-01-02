import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { LessonAnswer, LessonQuestion, LessonsHome } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { C, R, S } from "@/lib/theme";
import { Button, Card, Chip, Empty, ErrorView, Loading, Notice, s as ui } from "@/components/ui";
import { AnswerItem } from "@/components/AnswerItem";

type Detail = { question: LessonQuestion; answers: LessonAnswer[]; myVotes: number; maxVotes: number };

/** Une question : contexte, ma leçon, les réponses (votes), mes points, les semaines passées. */
export function QuestionScreen({ id, home }: { id: string; home?: LessonsHome }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [order, setOrder] = useState<"votes" | "recentes">("votes");
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["lessons", id, order], queryFn: () => api<Detail>(`/lessons/${id}${order === "recentes" ? "?tri=recentes" : ""}`) });
  const mine = q.data?.answers.find((a) => a.mine);
  const save = useMutation({
    mutationFn: () => api(`/lessons/${id}`, { body: { body: draft ?? "" } }),
    onSuccess: () => { setDraft(null); qc.invalidateQueries({ queryKey: ["lessons"] }); },
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const { question, answers, myVotes, maxVotes } = q.data;
  const ranked = answers.filter((a) => a.status === "publie" && a.voteCount > 0).sort((x, y) => y.voteCount - x.voteCount);
  const podium = (a: LessonAnswer) => { const r = ranked.find((x) => x.id === a.id)?.rank; return r && r <= 3 ? r : undefined; };
  const past = (home?.past ?? []).filter((p) => p.id !== id);

  return (
    <FlatList
      style={{ backgroundColor: C.mist }}
      contentContainerStyle={{ padding: S.lg, paddingBottom: 120 }}
      data={answers}
      keyExtractor={(a) => a.id}
      renderItem={({ item }) => <AnswerItem a={item} open={question.open} podium={podium(item)} onError={setError} />}
      refreshing={q.isRefetching}
      onRefresh={() => q.refetch()}
      ListHeaderComponent={
        <View>
          <Card style={{ backgroundColor: C.deep, marginBottom: S.md }}>
            <Text style={st.kicker}>LEÇONS DU CULTE</Text>
            <Text style={st.title}>{question.title}</Text>
            {question.context ? <Text style={st.context}>{question.context}</Text> : null}
            <Text style={st.meta}>{question.open ? `Réponses et votes jusqu'au ${formatDate(question.closesAt, { weekday: "long", day: "numeric", month: "long" })}` : `Close le ${formatDate(question.closesAt, { day: "numeric", month: "long" })}`} · {question.answerCount} leçon{question.answerCount > 1 ? "s" : ""}</Text>
            {question.clip && <Pressable onPress={() => router.push(`/video/${question.clip!.slug}`)} style={st.clip}><Ionicons name="play-circle-outline" size={18} color={C.gold} /><Text style={{ color: C.gold, fontWeight: "700" }}>Revoir la prédication</Text></Pressable>}
          </Card>

          {home?.points && (
            <Card onPress={() => router.push("/lecons/classement")} label="Mes points et le classement" style={{ marginBottom: S.md }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
                <Ionicons name="trophy-outline" size={26} color={C.gold} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.h2}>{home.points.semaine} pts cette semaine</Text>
                  <Text style={ui.small}>{home.points.mois} ce mois-ci · {home.points.total} au total · {home.points.podiums} retenue{home.points.podiums > 1 ? "s" : ""}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={C.muted} />
              </View>
            </Card>
          )}

          {question.open && (user ? (
            draft !== null || !mine ? (
              <Card style={{ marginBottom: S.md }}>
                <Text style={ui.h2}>{mine ? "Modifier ma leçon" : "Ma leçon"}</Text>
                <TextInput value={draft ?? ""} onChangeText={setDraft} multiline maxLength={1500} placeholder="Qu'avez-vous retenu ? Une vérité, un verset, une décision pour votre vie…"
                  placeholderTextColor={C.muted} style={st.input} />
                {save.error && <Notice tone="danger">{save.error.message}</Notice>}
                <View style={{ flexDirection: "row", gap: S.sm, marginTop: S.md }}>
                  {mine && <Button title="Annuler" variant="ghost" onPress={() => setDraft(null)} style={{ flex: 1 }} />}
                  <Button title={mine ? "Enregistrer" : "Proposer (+10 pts)"} variant="gold" onPress={() => save.mutate()} loading={save.isPending} disabled={(draft ?? "").trim().length < 20} style={{ flex: 1 }} />
                </View>
                <Text style={[ui.small, { marginTop: S.sm }]}>Une réponse par personne, modifiable jusqu&apos;à la clôture. 20 caractères au moins.</Text>
              </Card>
            ) : (
              <Button title="Modifier ma leçon" variant="ghost" icon="create-outline" onPress={() => setDraft(mine.body)} style={{ marginBottom: S.md }} />
            )
          ) : (
            <Card style={{ marginBottom: S.md }}>
              <Text style={ui.p}>Connectez-vous pour proposer votre leçon et voter pour celles qui vous édifient.</Text>
              <Button title="Se connecter" onPress={() => router.push("/connexion")} style={{ marginTop: S.md }} />
            </Card>
          ))}
          {!question.open && <Notice tone="info">Question close : les trois leçons les plus votées sont retenues et rapportent des points bonus.</Notice>}

          <View style={st.bar}>
            <Chip label="Les plus votées" active={order === "votes"} onPress={() => setOrder("votes")} />
            <Chip label="Récentes" active={order === "recentes"} onPress={() => setOrder("recentes")} />
            {question.open && user ? <Text style={[ui.small, { marginLeft: "auto" }]}>Vos votes : {myVotes}/{maxVotes}</Text> : null}
          </View>
          {error && <Notice tone="warn">{error}</Notice>}
        </View>
      }
      ListEmptyComponent={<Empty text="Aucune leçon pour l'instant. Soyez le premier à partager ce que vous avez retenu." />}
      ListFooterComponent={past.length > 0 ? (
        <View style={{ marginTop: S.xl }}>
          <Text style={[ui.h2, { marginBottom: S.sm }]}>Les semaines précédentes</Text>
          {past.slice(0, 6).map((p) => (
            <Card key={p.id} onPress={() => router.push(`/lecons/${p.id}`)} label={p.title}>
              <Text style={ui.small}>{formatDate(p.opensAt, { day: "numeric", month: "long" })} · {p.answerCount} leçon{p.answerCount > 1 ? "s" : ""}</Text>
              <Text style={[ui.h2, { fontSize: 15, marginTop: 2 }]}>{p.title}</Text>
              {p.top && <Text style={st.top} numberOfLines={3}>« {p.top.body} » — {p.top.authorName}</Text>}
            </Card>
          ))}
        </View>
      ) : undefined}
    />
  );
}

const st = StyleSheet.create({
  kicker: { color: C.gold, fontWeight: "700", fontSize: 12, letterSpacing: 1 },
  title: { color: C.white, fontSize: 20, fontWeight: "800", marginTop: 4, lineHeight: 26 },
  context: { color: "#C8D3EC", marginTop: 6, lineHeight: 20 },
  meta: { color: "#C8D3EC", marginTop: S.md, fontSize: 12 },
  clip: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: S.md },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: S.md, minHeight: 110, color: C.ink, backgroundColor: C.white, textAlignVertical: "top", marginTop: S.sm },
  bar: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: S.sm, marginBottom: S.md },
  top: { marginTop: S.sm, color: C.muted, borderLeftWidth: 3, borderLeftColor: C.gold, paddingLeft: S.sm, fontStyle: "italic" },
});
