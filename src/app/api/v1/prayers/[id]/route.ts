import { getSession } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { deletePrayer, getPrayer, userMessage } from "@/lib/community";
import { prayerView } from "@/lib/api-views";

type P = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: P) {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  const p = await getPrayer(session, (await params).id);
  return p ? ok({ prayer: prayerView(p) }) : fail("Sujet introuvable.", 404);
}

export async function DELETE(_: Request, { params }: P) {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  try { await deletePrayer(session, (await params).id); return ok({ ok: true }); } catch (e) { return fail(userMessage(e), 404); }
}
