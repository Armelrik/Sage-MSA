import { Alert, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import Constants from "expo-constants";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "@tanstack/react-query";
import { api, API_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatMinutes, useUsage } from "@/lib/usage";
import type { Me } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { C, R, S } from "@/lib/theme";
import { Button, Card, Chip, Empty, Screen, Section, s as ui } from "@/components/ui";

const LINKS: { icon: keyof typeof Ionicons.glyphMap; label: string; href: Href }[] = [
  { icon: "school-outline", label: "Comprendre la Bible", href: "/comprendre" },
  { icon: "hand-left-outline", label: "Sujets de prière", href: "/priere" },
  { icon: "chatbubbles-outline", label: "Leçons du culte", href: "/lecons" },
  { icon: "trophy-outline", label: "Classement des leçons", href: "/lecons/classement" },
  { icon: "calendar-outline", label: "Programmes", href: "/programmes" },
  { icon: "videocam-outline", label: "Culte en direct", href: "/direct" },
  { icon: "radio-outline", label: "Radio MSA", href: "/radio" },
  { icon: "headset-outline", label: "Écouter les prédications", href: "/videos?audio=1" },
  { icon: "heart-outline", label: "Faire un don", href: "/dons" },
  { icon: "library-outline", label: "Bibliothèque Sophos", href: "/sophos" },
  { icon: "newspaper-outline", label: "News MSA", href: "/news" },
  { icon: "book-outline", label: "BTB Mag", href: "/bdm" },
  { icon: "leaf-outline", label: "Méditation du jour", href: "/meditation" },
  { icon: "search-outline", label: "Recherche", href: "/recherche" },
];

export default function PlusScreen() {
  const { user, logout } = useAuth();
  const usage = useUsage();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<Me>("/me"), enabled: !!user });

  const confirmLogout = () => {
    if (Platform.OS === "web") return void logout();
    Alert.alert("Se déconnecter ?", "Vous ne recevrez plus les notifications sur ce téléphone.", [
      { text: "Annuler", style: "cancel" },
      { text: "Se déconnecter", style: "destructive", onPress: () => void logout() },
    ]);
  };

  return (
    <Screen onRefresh={user ? () => me.refetch() : undefined}>
      {user ? (
        <Card style={{ backgroundColor: C.deep }}>
          <Text style={{ color: "#C8D3EC" }}>Bienvenue,</Text>
          <Text style={{ color: C.white, fontSize: 22, fontWeight: "800" }}>{user.name}</Text>
          <View style={{ flexDirection: "row", gap: S.sm, marginTop: S.md }}>
            <Button title={`Notifications${me.data?.unread ? ` (${me.data.unread})` : ""}`} icon="notifications-outline" onPress={() => router.push("/notifications")} style={{ flex: 1 }} variant="ghost" />
          </View>
        </Card>
      ) : (
        <Card>
          <Text style={ui.h2}>Votre espace Sage MSA</Text>
          <Text style={[ui.p, { marginVertical: S.sm }]}>Connectez-vous pour partager un témoignage, suivre son examen et recevoir les nouvelles de votre église.</Text>
          <Button title="Se connecter ou créer un compte" onPress={() => router.push("/connexion")} />
        </Card>
      )}

      <Button title="Partager mon témoignage" icon="heart-outline" onPress={() => router.push("/partager")} style={{ marginVertical: S.md, backgroundColor: C.gold, borderColor: C.gold }} />

      {user && (
        <Section title="Mes témoignages">
          {me.data?.submissions.length === 0 && <Empty text="Vous n'avez pas encore partagé de témoignage." />}
          {me.data?.submissions.map((t) => (
            <Card key={t.id} onPress={t.status === "publie" ? () => router.push(`/temoignage/${t.slug}`) : undefined}>
              <Text style={{ fontWeight: "700", color: C.ink, fontSize: 15 }}>{t.title}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, marginTop: 6 }}>
                <Chip label={t.statusLabel} tone={t.status === "publie" ? "ok" : t.status === "a_completer" || t.status === "rejete" ? "warn" : "gold"} />
                {t.submittedAt && <Text style={ui.small}>Envoyé le {formatDate(t.submittedAt)}</Text>}
              </View>
            </Card>
          ))}
        </Section>
      )}

      <Card onPress={() => router.push("/temps")} label="Mon temps d'utilisation" style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
        <Ionicons name="hourglass-outline" size={28} color={C.violet} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "700", color: C.ink, fontSize: 15 }}>Mon temps d&apos;utilisation</Text>
          <Text style={ui.small}>
            Aujourd&apos;hui : {formatMinutes(usage.today.total)}{usage.settings.dailyLimit ? ` sur ${usage.settings.dailyLimit} min` : " · fixer un objectif"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={C.muted} />
      </Card>

      <Section title="Découvrir">
        <View style={st.list}>
          {LINKS.map((l, i) => (
            <Pressable key={l.label} onPress={() => router.push(l.href)} style={[st.row, i > 0 && st.border]} accessibilityRole="link">
              <Ionicons name={l.icon} size={22} color={C.blue} />
              <Text style={[ui.p, { flex: 1 }]}>{l.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={C.muted} />
            </Pressable>
          ))}
        </View>
      </Section>

      <Section title="À propos">
        <View style={st.list}>
          <Pressable style={st.row} onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/confidentialite`)} accessibilityRole="link">
            <Ionicons name="shield-checkmark-outline" size={22} color={C.blue} /><Text style={[ui.p, { flex: 1 }]}>Confidentialité</Text><Ionicons name="open-outline" size={18} color={C.muted} />
          </Pressable>
          <Pressable style={[st.row, st.border]} onPress={() => WebBrowser.openBrowserAsync(API_URL)} accessibilityRole="link">
            <Ionicons name="globe-outline" size={22} color={C.blue} /><Text style={[ui.p, { flex: 1 }]}>Site Sage MSA</Text><Ionicons name="open-outline" size={18} color={C.muted} />
          </Pressable>
        </View>
      </Section>

      {user && <Button title="Se déconnecter" variant="ghost" icon="log-out-outline" onPress={confirmLogout} style={{ marginTop: S.xl }} />}
      {user && (
        <Text style={[ui.small, { textAlign: "center", marginTop: S.lg, color: C.danger, textDecorationLine: "underline" }]}
          onPress={() => router.push("/supprimer-compte")} accessibilityRole="link">
          Supprimer mon compte
        </Text>
      )}
      <Text style={[ui.small, { textAlign: "center", marginTop: S.lg }]}>Sage MSA · version {Constants.expoConfig?.version ?? "1.0.0"}</Text>
    </Screen>
  );
}

const st = StyleSheet.create({
  list: { backgroundColor: C.white, borderRadius: R.md, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: S.md, paddingHorizontal: S.lg, paddingVertical: 14 },
  border: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line },
});
