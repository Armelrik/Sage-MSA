import { useState } from "react";
import { KeyboardAvoidingView, Platform, Text } from "react-native";
import { router } from "expo-router";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { C, S } from "@/lib/theme";
import { Button, Field, Notice, Screen, s as ui } from "@/components/ui";

export default function DeleteAccountScreen() {
  const { user, logout } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return <Screen><Notice>Vous n&apos;êtes pas connecté.</Notice></Screen>;

  const submit = async () => {
    if (confirm.trim().toUpperCase() !== "SUPPRIMER") return setError("Tapez SUPPRIMER pour confirmer.");
    setBusy(true); setError(null);
    try {
      await api("/me", { method: "DELETE", body: { password } });
      await logout();
      router.replace("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "La suppression a échoué.");
    } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen>
        <Text style={ui.h1}>Supprimer mon compte</Text>
        <Text style={[ui.p, { marginBottom: S.md }]}>
          La suppression est définitive. Elle efface votre compte, vos préférences, vos notes et notifications, vos témoignages non publiés et vos fichiers privés.
        </Text>
        <Text style={[ui.p, { marginBottom: S.lg, color: C.muted }]}>
          Les témoignages déjà publiés avec votre accord restent en ligne sous le nom choisi à la publication, sans vos coordonnées. Pour les retirer aussi, écrivez au comité avant de supprimer votre compte.
        </Text>
        <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />
        <Field label="Tapez SUPPRIMER pour confirmer" value={confirm} onChangeText={setConfirm} autoCapitalize="characters" autoCorrect={false} />
        {error && <Notice tone="danger">{error}</Notice>}
        <Button title="Supprimer définitivement" variant="danger" icon="trash-outline" loading={busy} disabled={!password || !confirm} onPress={submit} style={{ marginTop: S.md }} />
        <Button title="Annuler" variant="ghost" onPress={() => router.back()} style={{ marginTop: S.sm }} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
