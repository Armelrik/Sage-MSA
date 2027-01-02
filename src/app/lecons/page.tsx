import Link from "next/link";
import { MessageSquareQuote } from "lucide-react";
import { getSession } from "@/lib/auth";
import { listQuestions, topAnswers } from "@/lib/lessons";
import { QuestionView } from "@/components/lessons/QuestionView";

export const metadata = { title: "Leçons du culte", description: "Chaque semaine : quelles leçons tirez-vous du dernier culte ? Proposez la vôtre et votez pour celles qui vous édifient." };
export const dynamic = "force-dynamic";

export default async function LessonsPage({ searchParams }: { searchParams: Promise<{ tri?: string }> }) {
  const { tri } = await searchParams;
  const session = await getSession();
  const questions = await listQuestions(session);
  const current = questions.find((q) => q.open) ?? questions[0];
  const past = questions.filter((q) => q.id !== current?.id);
  const pastTops = await Promise.all(past.slice(0, 6).map((q) => topAnswers(session, q.id, 1)));
  if (!current) {
    return (
      <div className="container-page max-w-2xl py-16 text-center">
        <MessageSquareQuote className="mx-auto h-10 w-10 text-msa-gold" />
        <h1 className="mt-3 text-2xl font-bold text-msa-deep">Leçons du culte</h1>
        <p className="mt-2 text-slate-600">Chaque semaine, le comité pose une question sur le dernier culte. Chacun propose la leçon qu&apos;il en a tirée et vote pour celles qui l&apos;édifient. La première question arrive bientôt.</p>
      </div>
    );
  }
  return (
    <>
      <QuestionView q={current} session={session} order={tri === "recentes" ? "recentes" : "votes"} />
      {past.length > 0 && (
        <section className="container-page pb-10">
          <h2 className="section-title mb-4">Les semaines précédentes</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {past.slice(0, 6).map((q, i) => (
              <Link key={q.id} href={`/lecons/${q.id}`} className="card block p-5 transition hover:shadow-lg">
                <p className="text-xs text-slate-500">{new Date(q.opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })} · {q.answerCount} leçon{q.answerCount > 1 ? "s" : ""}</p>
                <p className="mt-1 font-semibold text-msa-deep">{q.title}</p>
                {pastTops[i][0] && <p className="mt-2 line-clamp-3 border-l-4 border-msa-gold pl-3 text-sm text-slate-600">« {pastTops[i][0].body} » — {pastTops[i][0].authorName}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
