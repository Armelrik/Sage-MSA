import { z } from "zod";
import { registerUser, signSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { fail, ok } from "@/lib/api";

const body = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(120),
  email: z.string().trim().email("E-mail invalide").max(200),
  password: z.string().min(10, "Mot de passe : 10 caractères minimum").max(200),
  churchId: z.string().uuid().nullable().optional(),
});

export async function POST(req: Request) {
  if (!hasDatabase()) return fail("Service indisponible.", 503);
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Informations invalides.");
  try {
    const session = await registerUser({ ...parsed.data, churchId: parsed.data.churchId ?? null });
    return ok({ token: await signSession(session), user: { id: session.userId, name: session.name, roles: session.roles } }, { status: 201 });
  } catch {
    return fail("Impossible de créer le compte (e-mail déjà utilisé ?).", 409);
  }
}
