import { getSession } from "@/lib/auth";
import { getEvent } from "@/lib/data";
import { fail, ok } from "@/lib/api";
import { myRegistration, registerForEvent, unregisterFromEvent, userMessage } from "@/lib/community";

type P = { params: Promise<{ slug: string }> };

/** Inscription de l'utilisateur connecté à un programme. */
export async function GET(_: Request, { params }: P) {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  const e = await getEvent((await params).slug);
  if (!e) return fail("Programme introuvable.", 404);
  return ok({ registration: await myRegistration(session, e.id) });
}

export async function POST(req: Request, { params }: P) {
  const session = await getSession();
  if (!session) return fail("Connectez-vous pour vous inscrire.", 401);
  const e = await getEvent((await params).slug);
  if (!e) return fail("Programme introuvable.", 404);
  try {
    return ok({ registration: await registerForEvent(session, e.id, await req.json().catch(() => ({}))) });
  } catch (err) {
    return fail(userMessage(err, "L'inscription a échoué. Réessayez."), 409);
  }
}

export async function DELETE(_: Request, { params }: P) {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  const e = await getEvent((await params).slug);
  if (!e) return fail("Programme introuvable.", 404);
  await unregisterFromEvent(session, e.id);
  return ok({ registration: null });
}
