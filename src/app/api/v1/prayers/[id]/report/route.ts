import { getSession } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { reportPrayer, userMessage } from "@/lib/community";

/** Signaler un sujet inapproprié (masqué automatiquement après 3 signalements). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  const body = (await req.json().catch(() => null)) as { reason?: unknown } | null;
  try { await reportPrayer(session, (await params).id, typeof body?.reason === "string" ? body.reason : ""); return ok({ ok: true }); } catch (e) { return fail(userMessage(e)); }
}
