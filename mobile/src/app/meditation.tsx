import { useEffect, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Passage } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { getItem, setItem } from "@/lib/storage";
import { C, S } from "@/lib/theme";
import { Button, Card, ErrorView, Loading, Notice, Screen, s as ui } from "@/components/ui";

type Med = { date: string; meditation: Passage; verseOfDay: Passage; steps: { key: string; label: string; hint: string }[] };

export default function MeditationScreen() {
  const q = useQuery({ queryKey: ["meditation"], queryFn: () => api<Med>("/meditation") });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  // Journal personnel gardé uniquement sur le téléphone, une entrée par jour et par étape.
  const key = (date: string, step: string) => `sage-msa.journal.${date}.${step}`;
  useEffect(() => {
    if (!q.data) return;
    const d = q.data;
    Promise.all(d.steps.map(async (s) => [s.key, (await getItem(key(d.date, s.key))) ?? ""] as const)).then((e) => setNotes(Object.fromEntries(e)));
  }, [q.data]);

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data;
  const save = async () => {
    await Promise.all(d.steps.map((s) => setItem(key(d.date, s.key), notes[s.key]?.trim() ? notes[s.key] : null)));
    setSaved(true);
  };
  const open = (p: Passage) => router.push({ pathname: "/bible", params: { book: p.refObj.book, chapter: String(p.refObj.chapter), verse: String(p.refObj.verseStart) } });

  return (
    <Screen>
      <Text style={[ui.small, { textTransform: "capitalize" }]}>{formatDate(d.date, { weekday: "long", day: "numeric", month: "long" })}</Text>
      <Card style={{ backgroundColor: C.deep, marginTop: S.sm }} onPress={() => open(d.meditation)} label={`Lire ${d.meditation.ref}`}>
        <Text style={{ color: C.gold, fontWeight: "700", marginBottom: S.sm }}>{d.meditation.ref}</Text>
        <Text style={[ui.scripture, { color: C.white }]}>{d.meditation.text ?? "Ouvrez le passage dans la Bible."}</Text>
        <Text style={{ color: "#C8D3EC", marginTop: S.md, fontWeight: "600" }}>Lire dans la Bible →</Text>
      </Card>
      {d.steps.map((s, i) => (
        <View key={s.key} style={{ marginTop: S.lg }}>
          <Text style={ui.h2}>{i + 1}. {s.label}</Text>
          <Text style={[ui.small, { marginBottom: S.sm }]}>{s.hint}</Text>
          <TextInput multiline maxLength={1500} value={notes[s.key] ?? ""} accessibilityLabel={s.label}
            onChangeText={(t) => { setSaved(false); setNotes((n) => ({ ...n, [s.key]: t })); }}
            style={[ui.input, { minHeight: 90, textAlignVertical: "top" }]} placeholder="Mes notes…" placeholderTextColor="#9AA3B5" />
        </View>
      ))}
      <Button title={saved ? "Enregistré" : "Enregistrer mon journal"} icon={saved ? "checkmark" : "save-outline"} onPress={save} style={{ marginTop: S.xl }} />
      <Notice>Votre journal reste sur ce téléphone : il n&apos;est envoyé à personne.</Notice>
    </Screen>
  );
}
