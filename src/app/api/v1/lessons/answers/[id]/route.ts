import { getSession } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { userMessage } from "@/lib/community";
import { deleteAnswer } from "@/lib/lessons";

/** L'auteur supprime sa réponse (tant que la question est ouverte). */
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  try { await deleteAnswer(session, (await params).id); return ok({ ok: true }); } catch (e) { return fail(userMessage(e)); }
}
