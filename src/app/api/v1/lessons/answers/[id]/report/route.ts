import { getSession } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { userMessage } from "@/lib/community";
import { reportAnswer } from "@/lib/lessons";

/** Signaler une réponse (masquée automatiquement après 3 signalements). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  const body = (await req.json().catch(() => null)) as { reason?: unknown } | null;
  try { await reportAnswer(session, (await params).id, typeof body?.reason === "string" ? body.reason : ""); return ok({ ok: true }); } catch (e) { return fail(userMessage(e)); }
}
