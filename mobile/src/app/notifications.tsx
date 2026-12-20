import { useEffect, useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { AppNotification, NotifPrefs } from "@/lib/types";
import { appRoute, formatDate, formatTime } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import { useMeta } from "@/lib/useMeta";
import { pushRegistered, pushSupported, registerPush } from "@/lib/push";
import { C, R, S } from "@/lib/theme";
import { Button, Chip, Empty, ErrorView, Loading, Notice, Screen, Section, s as ui } from "@/components/ui";

type Resp = { unread: number; notifications: AppNotification[]; prefs: NotifPrefs };

export default function NotificationsScreen() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const meta = useMeta();
  const [tab, setTab] = useState<"list" | "prefs">("list");
  const q = useQuery({ queryKey: ["notifications"], queryFn: () => api<Resp>("/notifications"), enabled: !!user });
  const post = useMutation({
    mutationFn: (body: { read?: "all" | string[]; prefs?: NotifPrefs }) => api<{ unread: number }>("/notifications", { body }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["notifications"] }); qc.invalidateQueries({ queryKey: ["me"] }); },
  });

  if (!user) return (
    <Screen>
      <Empty text="Connectez-vous pour recevoir les notifications de votre église et suivre vos témoignages." />
      <Button title="Se connecter" onPress={() => router.push("/connexion")} />
    </Screen>
  );
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;

  const open = (n: AppNotification) => {
    if (!n.read) post.mutate({ read: [n.id] });
    const r = appRoute(n.href);
    if (r) router.push(r as never);
  };

  return (
    <Screen onRefresh={() => q.refetch()}>
      <View style={{ flexDirection: "row", gap: S.sm, marginBottom: S.lg }}>
        <Chip label={`Reçues${q.data.unread ? ` (${q.data.unread})` : ""}`} active={tab === "list"} onPress={() => setTab("list")} />
        <Chip label="Préférences" active={tab === "prefs"} onPress={() => setTab("prefs")} />
      </View>
      {tab === "list" ? (
        <>
          {q.data.unread > 0 && <Button title="Tout marquer comme lu" variant="ghost" icon="checkmark-done" onPress={() => post.mutate({ read: "all" })} style={{ marginBottom: S.md }} />}
          {q.data.notifications.length === 0 ? <Empty text="Aucune notification pour le moment." /> : q.data.notifications.map((n) => (
            <Pressable key={n.id} onPress={() => open(n)} accessibilityRole="button"
              style={{ backgroundColor: n.read ? C.white : "#EEF3FF", borderRadius: R.md, padding: S.lg, marginBottom: S.sm, borderLeftWidth: 4, borderLeftColor: n.read ? C.line : C.gold }}>
              <Text style={{ fontWeight: "700", color: C.ink, fontSize: 15 }}>{n.title}</Text>
              <Text style={ui.p}>{n.body}</Text>
              <Text style={[ui.small, { marginTop: 4 }]}>{formatDate(n.createdAt, { day: "numeric", month: "short" })} · {formatTime(n.createdAt)}</Text>
            </Pressable>
          ))}
        </>
      ) : (
        <Prefs initial={q.data.prefs} types={meta.data?.notificationTypes ?? []} churches={meta.data?.churches ?? []}
          saving={post.isPending} saved={post.isSuccess} onSave={(prefs) => post.mutate({ prefs })} />
      )}
    </Screen>
  );
}

function Prefs({ initial, types, churches, saving, saved, onSave }: {
  initial: NotifPrefs; types: { code: string; label: string }[]; churches: { id: string; name: string }[];
  saving: boolean; saved: boolean; onSave: (p: NotifPrefs) => void;
}) {
  const [p, setP] = useState(initial);
  const [push, setPush] = useState<boolean | null>(null);
  const [pushMsg, setPushMsg] = useState<string | null>(null);
  useEffect(() => { pushRegistered().then(setPush); }, []);
  const set = (code: string, ch: "inApp" | "push", v: boolean) =>
    setP((x) => ({ ...x, types: { ...x.types, [code]: { ...x.types[code], [ch]: v } } }));

  return (
    <View>
      <Section title="Notifications sur ce téléphone">
        {push ? <Notice tone="ok">Les notifications push sont activées sur ce téléphone.</Notice> : (
          <>
            <Text style={[ui.p, { marginBottom: S.sm }]}>Recevez une alerte quand un programme approche ou qu&apos;un témoignage est publié.</Text>
            <Button title="Activer les notifications push" icon="notifications-outline" disabled={!pushSupported}
              onPress={async () => { const err = await registerPush().catch(() => "L'activation a échoué. Réessayez."); setPushMsg(err); setPush(!err); }} />
            {pushMsg && <Notice tone="warn">{pushMsg}</Notice>}
          </>
        )}
      </Section>
      <Section title="Mon église">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Chip label="Toutes" active={!p.churchId} onPress={() => setP({ ...p, churchId: null })} />
          {churches.map((c) => <Chip key={c.id} label={c.name} active={p.churchId === c.id} onPress={() => setP({ ...p, churchId: c.id })} />)}
        </View>
      </Section>
      <Section title="Que voulez-vous recevoir ?">
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: S.lg, paddingRight: 4 }}>
          <Text style={ui.small}>Dans l&apos;app</Text><Text style={ui.small}>Push</Text>
        </View>
        {types.map((t) => (
          <View key={t.code} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line }}>
            <Text style={[ui.p, { flex: 1 }]}>{t.label}</Text>
            <Switch value={p.types[t.code]?.inApp ?? true} onValueChange={(v) => set(t.code, "inApp", v)} accessibilityLabel={`${t.label} dans l'application`} trackColor={{ true: C.sky }} />
            <Switch value={p.types[t.code]?.push ?? false} onValueChange={(v) => set(t.code, "push", v)} accessibilityLabel={`${t.label} en push`} trackColor={{ true: C.sky }} />
          </View>
        ))}
      </Section>
      <Button title={saved ? "Préférences enregistrées" : "Enregistrer"} loading={saving} onPress={() => onSave(p)} style={{ marginTop: S.lg }} />
    </View>
  );
}
