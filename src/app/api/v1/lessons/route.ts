import { getSession } from "@/lib/auth";
import { ok } from "@/lib/api";
import { listQuestions, myPoints, POINTS_RULES, topAnswers } from "@/lib/lessons";

// Leçons du culte : questions publiées (lecture libre), points du membre connecté.
export async function GET() {
  const session = await getSession();
  const questions = await listQuestions(session, 20);
  const current = questions.find((q) => q.open) ?? null;
  const past = questions.filter((q) => q.id !== current?.id).slice(0, 10);
  const tops = await Promise.all(past.map((q) => topAnswers(session, q.id, 1)));
  return ok({
    current, points: await myPoints(session), rules: POINTS_RULES.map(([label, points]) => ({ label, points })),
    past: past.map((q, i) => ({ ...q, top: tops[i][0] ?? null })),
  });
}
