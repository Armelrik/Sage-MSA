import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { LessonsHome } from "@/lib/types";
import { QuestionScreen } from "@/components/LessonQuestion";

export default function LessonDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const home = useQuery({ queryKey: ["lessons", "home"], queryFn: () => api<LessonsHome>("/lessons") });
  return <QuestionScreen id={id} home={home.data} />;
}
