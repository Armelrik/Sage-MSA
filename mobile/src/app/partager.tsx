import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import * as WebBrowser from "expo-web-browser";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useQueryClient } from "@tanstack/react-query";
import { api, API_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useMeta } from "@/lib/useMeta";
import { loadDraft, saveDraft } from "@/lib/storage";
import { formatDate } from "@/lib/format";
import { C, R, S } from "@/lib/theme";
import { Button, Chip, Empty, Field, Loading, Notice, Section, s as ui } from "@/components/ui";

const STEPS = ["Vous", "Événement", "Récit", "Écritures", "Fichiers", "Envoi"];
const ASSOC = [
  ["predication", "Pendant une prédication"],
  ["service_prophetique", "Pendant un service prophétique"],
  ["personnel", "Reçu ou médité personnellement"],
  ["priere", "Pendant un temps de prière"],
  ["a_posteriori", "Associé après l'événement"],
  ["autre", "Autre"],
] as const;
const MAX_FILES = 6;
const MAX_BYTES = 4 * 1024 * 1024;
const DRAFT = "temoignage-brouillon";

type Attachment = { id: string; name: string; kind: string; preview: string | null; medical: boolean; caption: string };
type Form = {
  name: string; email: string; phone: string; churchId: string; anonymous: boolean; publicName: string;
  eventId: string; eventDate: string; place: string; speakerId: string;
  title: string; situation: string; circonstances: string; deroulement: string; resultat: string; resultDate: string;
  categoryIds: string[]; verses: { ref: string; version: string; association: string; note: string }[];
  videoUrl: string; videoStart: string; videoEnd: string; attachments: Attachment[];
  consentPublication: boolean; consentMedia: boolean; consentPrivacy: boolean;
};
type Result = { ok: boolean; message: string; errors?: Record<string, string>; status?: string };

const empty: Form = {
  name: "", email: "", phone: "", churchId: "", anonymous: false, publicName: "",
  eventId: "", eventDate: "", place: "", speakerId: "",
  title: "", situation: "", circonstances: "", deroulement: "", resultat: "", resultDate: "",
  categoryIds: [], verses: [], videoUrl: "", videoStart: "", videoEnd: "", attachments: [],
  consentPublication: false, consentMedia: false, consentPrivacy: false,
};
const STEP_OF: Record<string, number> = {
  name: 0, email: 0, phone: 0, churchId: 0, publicName: 0, eventDate: 1, place: 1,
  title: 2, situation: 2, circonstances: 2, deroulement: 2, resultat: 2, categoryIds: 2,
  videoUrl: 3, videoStart: 3, videoEnd: 3, attachments: 4, consentPublication: 5, consentPrivacy: 5,
};

export default function ShareScreen() {
  const { user } = useAuth();
  const meta = useMeta();
  const qc = useQueryClient();
  const scroll = useRef<ScrollViewInstance>(null);
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [medical, setMedical] = useState(false);

  useEffect(() => { loadDraft<Form>(DRAFT).then((d) => setF({ ...empty, name: user?.name ?? "", ...d })); }, [user?.name]);
  useEffect(() => { if (f && !result?.ok) saveDraft(DRAFT, f); }, [f, result?.ok]);

  if (!user) return (
    <View style={{ flex: 1, padding: S.lg, backgroundColor: C.mist }}>
      <Empty text="Connectez-vous pour partager ce que Dieu a fait dans votre vie. Votre témoignage sera examiné par le comité avant publication." />
      <Button title="Se connecter ou créer un compte" onPress={() => router.push("/connexion")} />
    </View>
  );
  if (!f || meta.isPending) return <Loading />;
  const m = meta.data;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => (x ? { ...x, [k]: v } : x));
  const err = (k: string) => result?.errors?.[k];
  const goto = (i: number) => { setStep(i); scroll.current?.scrollTo({ y: 0, animated: false }); };

  const submit = async (asDraft = false) => {
    setSending(true);
    try {
      const { attachments, ...rest } = f;
      const r = await api<Result>("/testimonies", { body: { ...rest, attachments: attachments.map((a) => ({ id: a.id, caption: a.caption || undefined })), asDraft } });
      setResult(r);
      if (r.ok) { await saveDraft(DRAFT, null); qc.invalidateQueries({ queryKey: ["me"] }); }
      else if (r.errors) {
        const first = Object.keys(r.errors)[0] ?? "";
        const s = STEP_OF[first.split(".")[0]] ?? (first.startsWith("verses") ? 3 : step);
        goto(s);
      }
    } catch (e) {
      setResult({ ok: false, message: e instanceof Error ? e.message : "Envoi impossible." });
    } finally { setSending(false); }
  };

  const addFile = async (source: "photo" | "camera" | "pdf") => {
    setUploadError(null);
    if (f.attachments.length >= MAX_FILES) return setUploadError(`${MAX_FILES} fichiers maximum.`);
    let file: { uri: string; name: string; type: string; size?: number | null } | null = null;
    if (source === "pdf") {
      const r = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/*"], copyToCacheDirectory: true });
      if (r.canceled) return;
      const a = r.assets[0];
      file = { uri: a.uri, name: a.name, type: a.mimeType ?? "application/pdf", size: a.size };
    } else {
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.7, exif: false };
      if (source === "camera") {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return setUploadError("Autorisez l'appareil photo dans les réglages du téléphone.");
      }
      const r = source === "camera" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (r.canceled) return;
      const a = r.assets[0];
      file = { uri: a.uri, name: a.fileName ?? `photo-${Date.now()}.jpg`, type: a.mimeType ?? "image/jpeg", size: a.fileSize };
    }
    if (file.size && file.size > MAX_BYTES) return setUploadError("Fichier trop volumineux (4 Mo maximum).");
    setUploading(true);
    try {
      const form = new FormData();
      if (Platform.OS === "web") form.append("file", await (await fetch(file.uri)).blob(), file.name);
      else form.append("file", { uri: file.uri, name: file.name, type: file.type } as unknown as Blob);
      form.append("purpose", "testimony");
      if (medical) form.append("medical", "1");
      const up = await api<{ id: string; kind: string; name: string }>("/upload", { form });
      set("attachments", [...f.attachments, { id: up.id, name: up.name, kind: up.kind, preview: up.kind === "image" ? file.uri : null, medical, caption: "" }]);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Envoi du fichier impossible.");
    } finally { setUploading(false); }
  };

  if (result?.ok) return (
    <View style={{ flex: 1, padding: S.xl, backgroundColor: C.mist, alignItems: "center", justifyContent: "center", gap: S.lg }}>
      <Ionicons name="checkmark-circle" size={72} color={C.ok} />
      <Text style={[ui.h1, { textAlign: "center" }]}>Témoignage envoyé</Text>
      <Text style={[ui.p, { textAlign: "center" }]}>{result.message}</Text>
      <Button title="Voir mes témoignages" onPress={() => router.replace("/plus")} />
      <Button title="Retour à l'accueil" variant="ghost" onPress={() => router.replace("/")} />
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.mist }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <View style={st.steps}>
        {STEPS.map((s, i) => (
          <Pressable key={s} onPress={() => goto(i)} style={st.stepItem} accessibilityLabel={`Étape ${i + 1} : ${s}`} accessibilityState={{ selected: i === step }}>
            <View style={[st.dot, i <= step && { backgroundColor: C.gold }]}><Text style={[st.dotText, i <= step && { color: C.deep }]}>{i + 1}</Text></View>
            <Text style={[st.stepLabel, i === step && { color: C.white }]} numberOfLines={1}>{s}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: S.lg, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        {result && !result.ok && <Notice tone="danger">{result.message}</Notice>}

        {step === 0 && (
          <View>
            <Text style={ui.h2}>Qui témoigne ?</Text>
            <Text style={[ui.small, { marginBottom: S.lg }]}>Vos coordonnées restent réservées au comité : elles ne sont jamais publiées.</Text>
            <Field label="Nom et prénom" value={f.name} onChangeText={(v) => set("name", v)} error={err("name")} />
            <Field label="E-mail" value={f.email} onChangeText={(v) => set("email", v)} keyboardType="email-address" autoCapitalize="none" error={err("email")} />
            <Field label="Téléphone (facultatif)" value={f.phone} onChangeText={(v) => set("phone", v)} keyboardType="phone-pad" />
            <Text style={ui.label}>Église</Text>
            <View style={st.wrap}>{m?.churches.map((c) => <Chip key={c.id} label={c.name} active={f.churchId === c.id} onPress={() => set("churchId", c.id)} />)}</View>
            {err("churchId") && <Text style={ui.error}>{err("churchId")}</Text>}
            <Check value={f.anonymous} onChange={(v) => set("anonymous", v)}>Publier de façon anonyme</Check>
            {!f.anonymous && <Field label="Nom affiché (facultatif)" hint="Par exemple « Awa K. » — par défaut votre nom." value={f.publicName} onChangeText={(v) => set("publicName", v)} />}
          </View>
        )}

        {step === 1 && (
          <View>
            <Text style={ui.h2}>Où et quand ?</Text>
            <Text style={[ui.small, { marginBottom: S.lg }]}>Si c&apos;est arrivé lors d&apos;un programme MSA, choisissez-le.</Text>
            <Text style={ui.label}>Programme (facultatif)</Text>
            <View style={st.wrap}>
              <Chip label="Aucun" active={!f.eventId} onPress={() => set("eventId", "")} />
              {m?.events.slice(0, 30).map((e) => (
                <Chip key={e.id} label={`${e.name} · ${formatDate(e.date, { day: "numeric", month: "short", year: "numeric" })}`} active={f.eventId === e.id}
                  onPress={() => setF((x) => x && ({ ...x, eventId: e.id, eventDate: x.eventDate || e.date.slice(0, 10), speakerId: x.speakerId || e.speakerIds[0] || "", churchId: x.churchId || e.churchId || "" }))} />
              ))}
            </View>
            <Field label="Date de l'événement" placeholder="AAAA-MM-JJ" value={f.eventDate} onChangeText={(v) => set("eventDate", v)} error={err("eventDate")} />
            <Field label="Lieu (facultatif)" value={f.place} onChangeText={(v) => set("place", v)} />
            <Text style={ui.label}>Intervenant (facultatif)</Text>
            <View style={st.wrap}>
              <Chip label="Aucun" active={!f.speakerId} onPress={() => set("speakerId", "")} />
              {m?.speakers.map((s) => <Chip key={s.id} label={s.name} active={f.speakerId === s.id} onPress={() => set("speakerId", s.id)} />)}
            </View>
          </View>
        )}

        {step === 2 && (
          <View>
            <Text style={ui.h2}>Votre récit</Text>
            <Text style={[ui.small, { marginBottom: S.lg }]}>Racontez simplement, avec des faits précis.</Text>
            <Field label="Titre" value={f.title} onChangeText={(v) => set("title", v)} error={err("title")} placeholder="Ex. : Guérie d'une douleur au dos" />
            <Field label="La situation au départ" multiline value={f.situation} onChangeText={(v) => set("situation", v)} error={err("situation")} />
            <Field label="Les circonstances (facultatif)" multiline value={f.circonstances} onChangeText={(v) => set("circonstances", v)} />
            <Field label="Ce qui s'est passé" multiline value={f.deroulement} onChangeText={(v) => set("deroulement", v)} error={err("deroulement")} />
            <Field label="Le résultat constaté" multiline value={f.resultat} onChangeText={(v) => set("resultat", v)} error={err("resultat")} />
            <Field label="Date du résultat (facultatif)" placeholder="AAAA-MM-JJ" value={f.resultDate} onChangeText={(v) => set("resultDate", v)} />
            <Text style={ui.label}>Catégories</Text>
            <View style={st.wrap}>
              {m?.categories.map((c) => (
                <Chip key={c.id} label={c.name} active={f.categoryIds.includes(c.id)}
                  onPress={() => set("categoryIds", f.categoryIds.includes(c.id) ? f.categoryIds.filter((x) => x !== c.id) : [...f.categoryIds, c.id])} />
              ))}
            </View>
            {err("categoryIds") && <Text style={ui.error}>{err("categoryIds")}</Text>}
          </View>
        )}

        {step === 3 && (
          <View>
            <Text style={ui.h2}>Écritures et vidéo</Text>
            <Text style={[ui.small, { marginBottom: S.lg }]}>Un verset a-t-il accompagné ce que vous avez vécu ? (facultatif)</Text>
            {f.verses.map((v, i) => (
              <View key={i} style={st.box}>
                <Field label="Référence" placeholder="Marc 5:34" value={v.ref} error={err(`verses.${i}.ref`)}
                  onChangeText={(t) => set("verses", f.verses.map((x, j) => (j === i ? { ...x, ref: t } : x)))} />
                <Text style={ui.label}>Comment ce verset est-il lié ?</Text>
                <View style={st.wrap}>
                  {ASSOC.map(([k, l]) => <Chip key={k} label={l} active={v.association === k} onPress={() => set("verses", f.verses.map((x, j) => (j === i ? { ...x, association: k } : x)))} />)}
                </View>
                <Field label="Note (facultatif)" value={v.note} onChangeText={(t) => set("verses", f.verses.map((x, j) => (j === i ? { ...x, note: t } : x)))} />
                <Button title="Retirer ce verset" variant="ghost" icon="trash-outline" onPress={() => set("verses", f.verses.filter((_, j) => j !== i))} />
              </View>
            ))}
            {f.verses.length < 10 && <Button title="Ajouter un verset" variant="ghost" icon="add" onPress={() => set("verses", [...f.verses, { ref: "", version: "lsg", association: "predication", note: "" }])} />}
            <Section title="Vidéo de la prédication (facultatif)">
              <Field label="Lien YouTube ou Facebook" autoCapitalize="none" keyboardType="url" value={f.videoUrl} onChangeText={(v) => set("videoUrl", v)} error={err("videoUrl")} />
              <View style={{ flexDirection: "row", gap: S.md }}>
                <View style={{ flex: 1 }}><Field label="Début" placeholder="1:02:30" value={f.videoStart} onChangeText={(v) => set("videoStart", v)} /></View>
                <View style={{ flex: 1 }}><Field label="Fin" placeholder="1:05:00" value={f.videoEnd} onChangeText={(v) => set("videoEnd", v)} error={err("videoEnd")} /></View>
              </View>
            </Section>
          </View>
        )}

        {step === 4 && (
          <View>
            <Text style={ui.h2}>Photos et documents</Text>
            <Text style={[ui.small, { marginBottom: S.lg }]}>Photos, certificats, examens… (JPEG, PNG, WebP ou PDF, 4 Mo maximum, {MAX_FILES} fichiers). Ils sont vus uniquement par le comité, sauf les photos que celui-ci choisit de publier avec votre accord.</Text>
            {f.attachments.map((a, i) => (
              <View key={a.id} style={st.box}>
                <View style={{ flexDirection: "row", gap: S.md, alignItems: "center" }}>
                  {a.preview ? <Image alt="" source={{ uri: a.preview }} style={st.thumb} /> : <View style={[st.thumb, { alignItems: "center", justifyContent: "center" }]}><Ionicons name="document-text-outline" size={28} color={C.blue} /></View>}
                  <View style={{ flex: 1 }}>
                    <Text style={ui.p} numberOfLines={2}>{a.name}</Text>
                    {a.medical && <Text style={[ui.small, { color: C.violet }]}>Document médical · confidentiel</Text>}
                  </View>
                  <Pressable onPress={() => set("attachments", f.attachments.filter((_, j) => j !== i))} accessibilityLabel={`Retirer ${a.name}`} hitSlop={10}>
                    <Ionicons name="close-circle" size={26} color={C.danger} />
                  </Pressable>
                </View>
                <Field label="Légende (facultatif)" value={a.caption} onChangeText={(t) => set("attachments", f.attachments.map((x, j) => (j === i ? { ...x, caption: t } : x)))} />
              </View>
            ))}
            <Check value={medical} onChange={setMedical}>Le prochain fichier est un document médical (certificat, examen…)</Check>
            {uploading ? <Loading /> : (
              <View style={{ gap: S.sm }}>
                <Button title="Choisir une photo" variant="ghost" icon="images-outline" onPress={() => addFile("photo")} />
                {Platform.OS !== "web" && <Button title="Prendre une photo" variant="ghost" icon="camera-outline" onPress={() => addFile("camera")} />}
                <Button title="Joindre un document (PDF)" variant="ghost" icon="document-attach-outline" onPress={() => addFile("pdf")} />
              </View>
            )}
            {uploadError && <Notice tone="danger">{uploadError}</Notice>}
            <Notice>Documents médicaux : ils restent strictement confidentiels et ne sont jamais publiés.</Notice>
          </View>
        )}

        {step === 5 && (
          <View>
            <Text style={ui.h2}>Consentements</Text>
            <Check value={f.consentPublication} onChange={(v) => set("consentPublication", v)} error={err("consentPublication")}>J&apos;autorise le comité MSA à publier mon témoignage sur Sage MSA après vérification.</Check>
            <Check value={f.consentMedia} onChange={(v) => set("consentMedia", v)}>J&apos;autorise l&apos;utilisation des photos et vidéos que je fournis (droit à l&apos;image).</Check>
            <Check value={f.consentPrivacy} onChange={(v) => set("consentPrivacy", v)} error={err("consentPrivacy")}>
              J&apos;accepte la <Text style={{ color: C.sky, textDecorationLine: "underline" }} onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/confidentialite`)}>politique de confidentialité</Text>. Je peux demander le retrait ou la rectification à tout moment.
            </Check>
            <Section title="Récapitulatif">
              <Text style={ui.p}><Text style={{ fontWeight: "700" }}>{f.title || "Sans titre"}</Text></Text>
              <Text style={ui.small}>Par {f.anonymous ? "Anonyme" : f.publicName || f.name} · {m?.churches.find((c) => c.id === f.churchId)?.name ?? "église non choisie"}</Text>
              <Text style={ui.small}>{f.verses.length} verset(s) · {f.attachments.length} fichier(s){f.videoUrl ? " · vidéo" : ""}</Text>
            </Section>
            <Button title="Envoyer au comité" icon="send" loading={sending} onPress={() => submit(false)} style={{ marginTop: S.xl }} />
            <Button title="Enregistrer comme brouillon" variant="ghost" disabled={sending} onPress={() => submit(true)} style={{ marginTop: S.sm }} />
          </View>
        )}
      </ScrollView>
      <View style={st.footer}>
        <Button title="Précédent" variant="ghost" disabled={step === 0} onPress={() => goto(step - 1)} style={{ flex: 1 }} />
        {step < STEPS.length - 1 && <Button title="Suivant" onPress={() => goto(step + 1)} style={{ flex: 1 }} />}
      </View>
    </KeyboardAvoidingView>
  );
}

function Check({ value, onChange, children, error }: { value: boolean; onChange: (v: boolean) => void; children: React.ReactNode; error?: string }) {
  return (
    <View style={{ marginVertical: S.sm }}>
      <Pressable onPress={() => onChange(!value)} style={{ flexDirection: "row", gap: S.md, alignItems: "flex-start" }} accessibilityRole="checkbox" accessibilityState={{ checked: value }}>
        <Ionicons name={value ? "checkbox" : "square-outline"} size={24} color={value ? C.blue : C.muted} />
        <Text style={[ui.p, { flex: 1 }]}>{children}</Text>
      </Pressable>
      {error && <Text style={[ui.error, { marginLeft: 36 }]}>{error}</Text>}
    </View>
  );
}

const st = StyleSheet.create({
  steps: { flexDirection: "row", backgroundColor: C.deep, paddingVertical: S.sm, paddingHorizontal: S.xs },
  stepItem: { flex: 1, alignItems: "center", gap: 2 },
  dot: { width: 24, height: 24, borderRadius: R.pill, backgroundColor: "#2B3F70", alignItems: "center", justifyContent: "center" },
  dotText: { color: "#C8D3EC", fontWeight: "700", fontSize: 12 },
  stepLabel: { color: "#8FA0C8", fontSize: 10, fontWeight: "600" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: S.lg },
  box: { backgroundColor: C.white, borderRadius: R.md, padding: S.md, marginBottom: S.md, borderWidth: 1, borderColor: C.line },
  thumb: { width: 56, height: 56, borderRadius: R.sm, backgroundColor: C.mist },
  footer: { position: "absolute", bottom: 0, left: 0, right: 0, flexDirection: "row", gap: S.md, padding: S.lg, paddingBottom: S.xl, backgroundColor: C.white, borderTopWidth: 1, borderColor: C.line },
});
