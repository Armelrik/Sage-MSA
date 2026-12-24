import { getSession } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { answerPrayer, userMessage } from "@/lib/community";

/** L'auteur indique que sa prière a été exaucée (avec un mot facultatif). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  const body = (await req.json().catch(() => null)) as { note?: unknown } | null;
  try { await answerPrayer(session, (await params).id, typeof body?.note === "string" ? body.note : ""); return ok({ ok: true }); } catch (e) { return fail(userMessage(e)); }
}
