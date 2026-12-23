"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { createSession, destroySession, getSession, hashPassword, registerUser, verifyCredentials, deleteAccount, DEMO_ACCOUNTS, THROTTLED, THROTTLE_MESSAGE } from "@/lib/auth";
import { hasDatabase, withUser } from "@/lib/db";
import type { Role } from "@/lib/permissions";

export type AuthState = { error?: string };

const safeNext = (n: FormDataEntryValue | null) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/mon-espace");

export async function loginAction(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!hasDatabase()) return { error: "Aucune base Neon configurée : utilisez un compte de démonstration ci-dessous." };
  const session = await verifyCredentials(email, password);
  if (session === THROTTLED) return { error: THROTTLE_MESSAGE };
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

export type PasswordState = { ok?: boolean; error?: string };

export async function changePasswordAction(_: PasswordState, form: FormData): Promise<PasswordState> {
  const session = await getSession();
  if (!session || session.demo || !hasDatabase()) return { error: "Connectez-vous avec un compte réel." };
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < 10) return { error: "Le nouveau mot de passe doit faire au moins 10 caractères." };
  if (next !== String(form.get("confirm") ?? "")) return { error: "Les deux mots de passe ne correspondent pas." };
  const ok = await withUser(session.userId, async (db) => {
    const row = (await db.query("select password_hash from users where id = $1", [session.userId])).rows[0];
    if (!row || !(await bcrypt.compare(current, row.password_hash))) return false;
    await db.query("select auth_change_password($1)", [await hashPassword(next)]);
    return true;
  });
  if (!ok) return { error: "Mot de passe actuel incorrect." };
  await createSession({ ...session });
  return { ok: true };
}

export async function deleteAccountAction(_: PasswordState, form: FormData): Promise<PasswordState> {
  const session = await getSession();
  if (!session || session.demo || !hasDatabase()) return { error: "Connectez-vous avec un compte réel." };
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "SUPPRIMER") return { error: "Tapez SUPPRIMER pour confirmer." };
  const r = await deleteAccount(session, String(form.get("password") ?? ""));
  if ("error" in r) return { error: r.error };
  await destroySession();
  redirect("/?compte-supprime=1");
}
