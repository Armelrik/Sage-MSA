import { useState } from "react";
import { KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useAuth } from "@/lib/auth";
import { API_URL, ApiError } from "@/lib/api";
import { useMeta } from "@/lib/useMeta";
import { C, S } from "@/lib/theme";
import { Button, Chip, Field, Notice, Screen, Section, s as ui } from "@/components/ui";

export default function LoginScreen() {
  const { login, register } = useAuth();
  const meta = useMeta();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [churchId, setChurchId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const submit = async () => {
    setBusy(true); setError(null); setFields({});
    try {
      if (mode === "login") await login(email.trim(), password);
      else await register({ name: name.trim(), email: email.trim(), password, churchId });
      if (router.canGoBack()) router.back(); else router.replace("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Connexion impossible.");
      if (e instanceof ApiError && e.data && typeof e.data === "object" && "errors" in e.data) setFields((e.data as { errors: Record<string, string> }).errors ?? {});
    } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen>
        <View style={{ flexDirection: "row", gap: S.sm, marginBottom: S.lg }}>
          <Chip label="J'ai un compte" active={mode === "login"} onPress={() => setMode("login")} />
          <Chip label="Créer un compte" active={mode === "register"} onPress={() => setMode("register")} />
        </View>
        <Text style={ui.h1}>{mode === "login" ? "Connexion" : "Rejoindre Sage MSA"}</Text>
        <Text style={[ui.p, { color: C.muted, marginBottom: S.lg }]}>
          {mode === "login" ? "Retrouvez vos témoignages, vos notifications et vos préférences." : "Un compte vous permet de partager un témoignage et de suivre la vie de votre église."}
        </Text>
        {mode === "register" && <Field label="Nom et prénom" value={name} onChangeText={setName} autoComplete="name" error={fields.name} />}
        <Field label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={fields.email} />
        <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === "login" ? "current-password" : "new-password"}
          hint={mode === "register" ? "10 caractères minimum." : undefined} error={fields.password} onSubmitEditing={submit} />
        {mode === "register" && (
          <Section title="Mon église (facultatif)">
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {meta.data?.churches.map((c) => <Chip key={c.id} label={c.name} active={churchId === c.id} onPress={() => setChurchId(churchId === c.id ? null : c.id)} />)}
            </View>
          </Section>
        )}
        {error && <Notice tone="danger">{error}</Notice>}
        <Button title={mode === "login" ? "Se connecter" : "Créer mon compte"} loading={busy} onPress={submit} style={{ marginTop: S.lg }} />
        {mode === "register" && (
          <Text style={[ui.small, { marginTop: S.md }]}>
            En créant un compte, vous acceptez la{" "}
            <Text style={{ color: C.sky }} onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/confidentialite`)}>politique de confidentialité</Text>.
          </Text>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
