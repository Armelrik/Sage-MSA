"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession, registerUser, verifyCredentials, DEMO_ACCOUNTS } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import type { Role } from "@/lib/permissions";

export type AuthState = { error?: string };

const safeNext = (n: FormDataEntryValue | null) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/mon-espace");

export async function loginAction(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!hasDatabase()) return { error: "Aucune base Neon configurée : utilisez un compte de démonstration ci-dessous." };
  const session = await verifyCredentials(email, password);
  if (!session) return { error: "E-mail ou mot de passe incorrect." };
  await createSession(session);
  redirect(safeNext(form.get("next")));
}

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(10, "10 caractères minimum"),
  churchId: z.string().uuid().optional().or(z.literal("")),
});

export async function registerAction(_: AuthState, form: FormData): Promise<AuthState> {
  if (!hasDatabase()) return { error: "Aucune base Neon configurée : utilisez un compte de démonstration." };
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Informations invalides" };
  try {
    const session = await registerUser({ ...parsed.data, churchId: parsed.data.churchId || null });
    await createSession(session);
  } catch {
    return { error: "Impossible de créer le compte (e-mail déjà utilisé ?)." };
  }
  redirect(safeNext(form.get("next")));
}

export async function demoLoginAction(form: FormData) {
  if (hasDatabase()) return;
  const role = String(form.get("role")) as Role;
  const account = DEMO_ACCOUNTS.find((a) => a.role === role);
  if (!account) return;
  await createSession({ userId: `demo-${role}`, name: account.name, roles: role === "contributeur" ? ["contributeur"] : [role, "contributeur"], editorialLevel: role === "editorial" ? "responsable" : undefined, demo: true });
  redirect(safeNext(form.get("next")));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
