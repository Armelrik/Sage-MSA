import { getSession } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { userMessage } from "@/lib/community";
import { getQuestion, listAnswers, saveAnswer } from "@/lib/lessons";

/** Une question et ses réponses (?tri=recentes pour les plus récentes). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const q = await getQuestion(session, (await params).id);
  if (!q || q.status !== "publie") return fail("Question introuvable.", 404);
  const order = new URL(req.url).searchParams.get("tri") === "recentes" ? "recentes" : "votes";
  const answers = await listAnswers(session, q.id, order);
  return ok({ question: q, answers, myVotes: answers.filter((a) => a.votedByMe).length, maxVotes: 3 });
}

/** Proposer ou modifier sa réponse : { body }. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return fail("Connectez-vous pour proposer votre leçon.", 401);
  try {
    return ok({ answer: await saveAnswer(session, (await params).id, await req.json().catch(() => null)) }, { status: 201 });
  } catch (e) { return fail(userMessage(e)); }
}
