import { useState } from "react";
import { Alert, Linking, Platform, Text, View } from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, API_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cancelEventReminders, scheduleEventReminders } from "@/lib/reminders";
import type { EventDetail, Registration } from "@/lib/types";
import { C, S } from "@/lib/theme";
import { Button, Card, Chip, Field, Notice, s as ui } from "@/components/ui";

/** « Je participe » : inscription au programme et rappels sur le téléphone. */
export function RegisterCard({ e }: { e: EventDetail }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [seats, setSeats] = useState(1);
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const reg = e.registration!;
  const mine = useQuery({ queryKey: ["registration", e.slug], enabled: !!user, queryFn: () => api<{ registration: Registration }>(`/events/${e.slug}/registration`) });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["registration", e.slug] }); qc.invalidateQueries({ queryKey: ["event", e.slug] }); qc.invalidateQueries({ queryKey: ["my-registrations"] }); };

  const join = useMutation({
    mutationFn: () => api<{ registration: Registration }>(`/events/${e.slug}/registration`, { body: { seats, phone } }),
    onSuccess: async () => {
      refresh();
      const ok = await scheduleEventReminders(e).catch(() => false);
      setNote(Platform.OS === "web" ? null : ok ? "Rappels programmés sur ce téléphone : la veille à 19 h et une heure avant." : "Autorisez les notifications pour recevoir les rappels.");
    },
  });
  const leave = useMutation({
    mutationFn: () => api(`/events/${e.slug}/registration`, { method: "DELETE" }),
    onSuccess: async () => { refresh(); setNote(null); await cancelEventReminders(e.id).catch(() => {}); },
  });
  const confirmLeave = () => Platform.OS === "web" ? leave.mutate()
    : Alert.alert("Annuler votre inscription ?", "Vos rappels seront supprimés.", [{ text: "Non", style: "cancel" }, { text: "Oui, annuler", style: "destructive", onPress: () => leave.mutate() }]);

  const r = mine.data?.registration;
  const max = Math.min(reg.maxSeats, (reg.seatsLeft ?? 99) + (r?.seats ?? 0));
  const calendar = <Button title="Ajouter à mon agenda" variant="ghost" icon="calendar-outline" onPress={() => Linking.openURL(`${API_URL}/programmes/${e.slug}/calendrier`)} style={{ marginTop: S.sm }} />;

  return (
    <Card style={{ borderWidth: 1, borderColor: "rgba(217,165,44,0.4)", marginTop: S.md }}>
      <Text style={ui.h2}>Inscription</Text>
      {reg.seatsLeft !== null && <Text style={[ui.small, { marginBottom: S.sm }]}>{reg.seatsLeft > 0 ? `${reg.seatsLeft} place${reg.seatsLeft > 1 ? "s" : ""} restante${reg.seatsLeft > 1 ? "s" : ""}` : "Complet"}</Text>}
      {r ? (
        <>
          <Notice tone="ok">Vous participez{r.seats > 1 ? ` (${r.seats} places)` : ""}. Un rappel vous sera envoyé la veille et le jour même.</Notice>
          {note && <Text style={[ui.small, { marginTop: S.sm }]}>{note}</Text>}
          {calendar}
          <Button title="Annuler mon inscription" variant="ghost" onPress={confirmLeave} loading={leave.isPending} style={{ marginTop: S.sm }} />
        </>
      ) : !reg.open ? (
        <Text style={ui.p}>Les inscriptions sont closes.</Text>
      ) : !user ? (
        <>
          <Button title="Je participe" variant="gold" icon="ticket-outline" onPress={() => router.push("/connexion")} />
          {calendar}
        </>
      ) : (
        <>
          <Text style={[ui.small, { marginBottom: 6 }]}>Nombre de places</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: S.md }}>
            {Array.from({ length: Math.max(max, 1) }, (_, i) => i + 1).map((n) => <Chip key={n} label={String(n)} active={seats === n} onPress={() => setSeats(n)} />)}
          </View>
          <Field label="Téléphone (facultatif)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="+225 …" maxLength={30} />
          {join.error && <Notice tone="danger">{join.error.message}</Notice>}
          <Button title="Je participe" variant="gold" icon="ticket-outline" loading={join.isPending} onPress={() => join.mutate()} style={{ marginTop: S.sm }} />
          {calendar}
        </>
      )}
      {!user && <Text style={[ui.small, { marginTop: S.sm, color: C.muted }]}>Connectez-vous pour réserver votre place.</Text>}
    </Card>
  );
}
