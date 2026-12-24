import { getSession } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { prayFor, userMessage } from "@/lib/community";

/** « Je prie pour toi ». */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  try { return ok(await prayFor(session, (await params).id)); } catch (e) { return fail(userMessage(e)); }
}
