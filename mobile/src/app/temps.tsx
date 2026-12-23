import { Alert, Platform, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { dayKey, formatMinutes, NOURISHING, SECTIONS, useUsage, type UsageDay } from "@/lib/usage";
import { C, R, S } from "@/lib/theme";
import { Button, Card, Chip, Loading, Notice, Screen, Section, s as ui } from "@/components/ui";

const LIMITS = [0, 15, 30, 45, 60, 90, 120];
const BREAKS = [0, 15, 20, 30, 45, 60];
const BEDTIMES: (string | null)[] = [null, "21:00", "22:00", "23:00", "00:00"];
const DAYS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];

export default function TimeScreen() {
  const { ready, settings, days, today, setSettings, reset } = useUsage();
  if (!ready) return <Loading />;

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86_400_000);
    return { key: dayKey(d), label: i === 6 ? "auj." : DAYS[d.getDay()], day: days[dayKey(d)] };
  });
  const weekTotal = week.reduce((a, w) => a + (w.day?.total ?? 0), 0);
  const activeDays = week.filter((w) => (w.day?.total ?? 0) > 0).length;
  const max = Math.max(settings.dailyLimit * 60, ...week.map((w) => w.day?.total ?? 0), 60);
  const progress = settings.dailyLimit ? Math.min(1, today.total / (settings.dailyLimit * 60)) : 0;
  const over = settings.dailyLimit > 0 && today.total >= settings.dailyLimit * 60;
  const nourishing = (d?: UsageDay) => NOURISHING.reduce((a, k) => a + (d?.sections[k] ?? 0), 0);
  const weekSections: Record<string, number> = {};
  for (const w of week) for (const [k, v] of Object.entries(w.day?.sections ?? {})) weekSections[k] = (weekSections[k] ?? 0) + v;
  const split = Object.entries(weekSections).filter(([, v]) => v >= 30).sort((a, b) => b[1] - a[1]);
  const weekNourishing = week.reduce((a, w) => a + nourishing(w.day), 0);

  const confirmReset = () => {
    if (Platform.OS === "web") return reset();
    Alert.alert("Effacer l'historique ?", "Les temps enregistrés sur ce téléphone seront supprimés. Vos réglages sont conservés.", [
      { text: "Annuler", style: "cancel" }, { text: "Effacer", style: "destructive", onPress: reset },
    ]);
  };

  return (
    <Screen>
      <Card style={{ backgroundColor: C.deep }}>
        <Text style={{ color: "#C8D3EC" }}>Aujourd&apos;hui</Text>
        <Text style={st.big}>{formatMinutes(today.total)}</Text>
        {settings.dailyLimit > 0 ? (
          <>
            <View style={st.track}><View style={[st.fill, { width: `${progress * 100}%`, backgroundColor: over ? "#F59E0B" : C.gold }]} /></View>
            <Text style={{ color: "#C8D3EC", marginTop: 6 }}>
              {over ? "Objectif du jour atteint" : `Objectif : ${settings.dailyLimit} min · reste ${formatMinutes(settings.dailyLimit * 60 - today.total)}`}
            </Text>
          </>
        ) : <Text style={{ color: "#C8D3EC", marginTop: 4 }}>Fixez-vous un objectif quotidien ci-dessous.</Text>}
        {nourishing(today) >= 60 && (
          <Text style={{ color: C.gold, marginTop: S.sm, fontWeight: "600" }}>
            dont {formatMinutes(nourishing(today))} dans la Bible, la méditation et la lecture
          </Text>
        )}
      </Card>

      <Section title="Les 7 derniers jours">
        <Card>
          <View style={st.chart} accessibilityLabel={`Total de la semaine : ${formatMinutes(weekTotal)}`}>
            {settings.dailyLimit > 0 && <View style={[st.limitLine, { bottom: 20 + (settings.dailyLimit * 60 / max) * 120 }]} />}
            {week.map((w) => {
              const t = w.day?.total ?? 0;
              const n = nourishing(w.day);
              const h = (t / max) * 120;
              return (
                <View key={w.key} style={st.col}>
                  <View style={{ height: 120, justifyContent: "flex-end", width: "100%", alignItems: "center" }}>
                    <View style={[st.bar, { height: Math.max(h, t > 0 ? 3 : 0) }]}>
                      <View style={{ height: t ? (n / t) * Math.max(h, 3) : 0, backgroundColor: C.gold }} />
                    </View>
                  </View>
                  <Text style={[ui.small, { fontSize: 11 }, w.key === dayKey() && { color: C.blue, fontWeight: "700" }]}>{w.label}</Text>
                </View>
              );
            })}
          </View>
          <View style={st.legend}>
            <View style={st.legendItem}><View style={[st.dot, { backgroundColor: C.sky }]} /><Text style={ui.small}>Temps total</Text></View>
            <View style={st.legendItem}><View style={[st.dot, { backgroundColor: C.gold }]} /><Text style={ui.small}>Bible, méditation, lecture</Text></View>
          </View>
          <Text style={[ui.p, { marginTop: S.md }]}>
            {formatMinutes(weekTotal)} cette semaine{activeDays ? `, soit ${formatMinutes(weekTotal / activeDays)} par jour d'utilisation` : ""}.
          </Text>
          {weekTotal > 0 && <Text style={ui.small}>Part consacrée à la Parole et à la lecture : {Math.round((weekNourishing / weekTotal) * 100)} %</Text>}
        </Card>
      </Section>

      {split.length > 0 && (
        <Section title="Où passe mon temps">
          <Card>
            {split.map(([k, v]) => {
              const sec = SECTIONS[k] ?? SECTIONS.autres;
              return (
                <View key={k} style={{ marginBottom: S.md }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
                    <Ionicons name={sec.icon} size={18} color={sec.color} />
                    <Text style={[ui.p, { flex: 1 }]}>{sec.label}</Text>
                    <Text style={[ui.p, { fontWeight: "700" }]}>{formatMinutes(v)}</Text>
                  </View>
                  <View style={[st.track, { backgroundColor: C.mist, marginTop: 6 }]}>
                    <View style={[st.fill, { width: `${(v / split[0][1]) * 100}%`, backgroundColor: sec.color }]} />
                  </View>
                </View>
              );
            })}
          </Card>
        </Section>
      )}

      <Section title="Objectif quotidien">
        <Text style={[ui.small, { marginBottom: S.sm }]}>Un rappel s&apos;affiche quand il est atteint.</Text>
        <View style={st.wrap}>{LIMITS.map((m) => <Chip key={m} label={m ? `${m} min` : "Aucun"} active={settings.dailyLimit === m} onPress={() => setSettings({ dailyLimit: m })} />)}</View>
      </Section>
      <Section title="Rappel de pause">
        <Text style={[ui.small, { marginBottom: S.sm }]}>Une invitation à faire une pause après une longue utilisation sans interruption.</Text>
        <View style={st.wrap}>{BREAKS.map((m) => <Chip key={m} label={m ? `Toutes les ${m} min` : "Aucun"} active={settings.breakEvery === m} onPress={() => setSettings({ breakEvery: m })} />)}</View>
      </Section>
      <Section title="Heure du coucher">
        <Text style={[ui.small, { marginBottom: S.sm }]}>Passé cette heure, l&apos;application vous invite à vous reposer.</Text>
        <View style={st.wrap}>{BEDTIMES.map((b) => <Chip key={b ?? "none"} label={b ?? "Aucune"} active={settings.bedtime === b} onPress={() => setSettings({ bedtime: b })} />)}</View>
      </Section>

      <Notice>Ces mesures restent sur votre téléphone : elles ne sont envoyées à personne, pas même à l&apos;équipe MSA.</Notice>
      <Button title="Effacer l'historique" variant="ghost" icon="trash-outline" onPress={confirmReset} style={{ marginTop: S.md }} />
    </Screen>
  );
}

const st = StyleSheet.create({
  big: { color: C.white, fontSize: 40, fontWeight: "800", marginVertical: 4 },
  track: { height: 8, borderRadius: R.pill, backgroundColor: "rgba(255,255,255,0.18)", overflow: "hidden", marginTop: S.sm },
  fill: { height: "100%", borderRadius: R.pill },
  chart: { flexDirection: "row", alignItems: "flex-end", height: 150, gap: 6 },
  col: { flex: 1, alignItems: "center", gap: 6 },
  bar: { width: "70%", backgroundColor: C.sky, borderTopLeftRadius: 6, borderTopRightRadius: 6, overflow: "hidden", justifyContent: "flex-end" },
  limitLine: { position: "absolute", left: 0, right: 0, borderTopWidth: 1, borderStyle: "dashed", borderColor: C.gold },
  legend: { flexDirection: "row", gap: S.lg, marginTop: S.md, flexWrap: "wrap" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
});
