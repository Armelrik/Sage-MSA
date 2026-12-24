import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Prayer } from "@/lib/types";
import { ErrorView, Loading, Screen } from "@/components/ui";
import { PrayerItem } from "@/components/PrayerItem";

export default function PrayerDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({ queryKey: ["prayer", id], queryFn: () => api<{ prayer: Prayer }>(`/prayers/${id}`) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => q.refetch()} />;
  return <Screen onRefresh={() => q.refetch()}><PrayerItem p={q.data.prayer} link={false} /></Screen>;
}
