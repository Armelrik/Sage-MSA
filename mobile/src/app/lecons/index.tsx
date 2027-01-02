import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { LessonsHome } from "@/lib/types";
import { Empty, ErrorView, Loading, Screen } from "@/components/ui";
import { QuestionScreen } from "@/components/LessonQuestion";

/** Leçons du culte : la question en cours (ou la dernière), puis les semaines précédentes. */
export default function LessonsIndex() {
  const home = useQuery({ queryKey: ["lessons", "home"], queryFn: () => api<LessonsHome>("/lessons") });
  if (home.isPending) return <Loading />;
  if (home.isError) return <ErrorView error={home.error} onRetry={() => home.refetch()} />;
  const id = home.data.current?.id ?? home.data.past[0]?.id;
  if (!id) return <Screen><Empty text="Chaque semaine, le comité pose une question sur le dernier culte. La première question arrive bientôt." /></Screen>;
  return <QuestionScreen id={id} home={home.data} />;
}
