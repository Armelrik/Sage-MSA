import { getSession } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { userMessage } from "@/lib/community";
import { vote } from "@/lib/lessons";

/** Voter (POST) ou retirer son vote (DELETE). */
async function handle(on: boolean, params: Promise<{ id: string }>) {
  const session = await getSession();
  if (!session) return fail("Connectez-vous pour voter.", 401);
  try { return ok(await vote(session, (await params).id, on)); } catch (e) { return fail(userMessage(e)); }
}
export const POST = (_: Request, { params }: { params: Promise<{ id: string }> }) => handle(true, params);
export const DELETE = (_: Request, { params }: { params: Promise<{ id: string }> }) => handle(false, params);
