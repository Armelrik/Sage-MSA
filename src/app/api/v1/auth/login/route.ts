import { z } from "zod";
import { signSession, verifyCredentials, THROTTLED, THROTTLE_MESSAGE } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { fail, ok } from "@/lib/api";

const body = z.object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(200) });

export async function POST(req: Request) {
  if (!hasDatabase()) return fail("Service indisponible.", 503);
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("E-mail ou mot de passe manquant.");
  const session = await verifyCredentials(parsed.data.email, parsed.data.password, "application");
  if (session === THROTTLED) return fail(THROTTLE_MESSAGE, 429);
  if (!session) return fail("E-mail ou mot de passe incorrect.", 401);
  return ok({ token: await signSession(session), user: { id: session.userId, name: session.name, roles: session.roles } });
}
