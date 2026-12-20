import { useState } from "react";
import { View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { EventCard } from "@/lib/types";
import { S } from "@/lib/theme";
import { Chip, Empty, ErrorView, Loading, Screen } from "@/components/ui";
import { EventItem } from "@/components/cards";

export default function ProgrammesScreen() {
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const q = useQuery({ queryKey: ["events"], queryFn: () => api<{ upcoming: EventCard[]; past: EventCard[] }>("/events") });
  return (
    <Screen onRefresh={() => q.refetch()}>
      <View style={{ flexDirection: "row", gap: S.sm, marginBottom: S.lg }}>
        <Chip label="À venir" active={tab === "upcoming"} onPress={() => setTab("upcoming")} />
        <Chip label="Passés" active={tab === "past"} onPress={() => setTab("past")} />
      </View>
      {q.isPending ? <Loading /> : q.isError ? <ErrorView error={q.error} onRetry={() => q.refetch()} />
        : q.data[tab].length === 0 ? <Empty text={tab === "upcoming" ? "Aucun programme annoncé pour le moment." : "Aucun programme passé."} />
        : q.data[tab].map((e) => <EventItem key={e.id} e={e} />)}
    </Screen>
  );
}
