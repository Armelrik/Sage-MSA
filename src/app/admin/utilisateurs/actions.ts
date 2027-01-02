"use server";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { withUser } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { actionSession, dbError, str, type ActionState } from "@/lib/admin/guard";
import { ROLE_LABELS, type Role } from "@/lib/permissions";
import { setChurchesOfUser } from "@/lib/church-space";

const UUID = z.string().uuid();
const ROLES = Object.keys(ROLE_LABELS) as Role[];
const LEVELS = ["redacteur", "editeur", "responsable"];

type Result = ActionState & { password?: string };

export async function saveRolesAction(_: Result, f: FormData): Promise<Result> {
  const auth = await actionSession("users.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  if (!UUID.safeParse(id).success) return { error: "Compte introuvable." };
  const wanted = ROLES.filter((r) => f.get(`role_${r}`) === "on");
  if (!wanted.includes("contributeur")) wanted.push("contributeur");
  const level = LEVELS.includes(str(f, "editorialLevel")) ? str(f, "editorialLevel") : "redacteur";
  const churches = wanted.includes("responsable_eglise") ? f.getAll("church").map(String).filter((c) => UUID.safeParse(c).success) : [];
  if (wanted.includes("responsable_eglise") && churches.length === 0)
    return { error: "Cochez au moins une église pour un responsable d'église locale." };
  if (id === auth.session.userId && !wanted.includes("super_admin"))
    return { error: "Vous ne pouvez pas retirer votre propre rôle de super administrateur." };
  try {
    await withUser(auth.session.userId, async (c) => {
      const before = (await c.query(
        "select r.code, ur.editorial_level from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = $1", [id])).rows;
      await c.query("delete from user_roles ur using roles r where r.id = ur.role_id and ur.user_id = $1 and not (r.code = any($2))", [id, wanted]);
      await c.query(
        `insert into user_roles (user_id, role_id, editorial_level, granted_by)
         select $1, r.id, case when r.code = 'editorial' then $3 end, $4 from roles r where r.code = any($2)
         on conflict (user_id, role_id) do update set editorial_level = excluded.editorial_level, updated_at = now()`,
        [id, wanted, level, auth.session.userId]);
      await c.query("insert into audit_logs (actor_id, action, entity, entity_id, data) values ($1, 'roles.update', 'user', $2, $3)",
        [auth.session.userId, id, JSON.stringify({ before: before.map((b) => b.code), after: wanted, editorial_level: wanted.includes("editorial") ? level : null, churches })]);
    });
    await setChurchesOfUser(auth.session, id, churches);
    revalidatePath("/admin/utilisateurs");
    return { ok: true, message: "Rôles enregistrés. Ils s'appliquent dès la prochaine page consultée par la personne." };
  } catch (e) {
    return { error: dbError(e) };
  }
}

export async function toggleDisabledAction(_: Result, f: FormData): Promise<Result> {
  const auth = await actionSession("users.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  if (!UUID.safeParse(id).success) return { error: "Compte introuvable." };
  if (id === auth.session.userId) return { error: "Vous ne pouvez pas suspendre votre propre compte." };
  try {
    const disabled = await withUser(auth.session.userId, async (c) => {
      const r = await c.query(
        `update users set disabled_at = case when disabled_at is null then now() end, updated_at = now() where id = $1 returning disabled_at`, [id]);
      if (!r.rowCount) throw new Error("introuvable");
      const d = r.rows[0].disabled_at !== null;
      await c.query("insert into audit_logs (actor_id, action, entity, entity_id) values ($1, $2, 'user', $3)",
        [auth.session.userId, d ? "account.disable" : "account.enable", id]);
      return d;
    });
    revalidatePath("/admin/utilisateurs");
    return { ok: true, message: disabled ? "Compte suspendu : la personne est déconnectée immédiatement." : "Compte réactivé." };
  } catch (e) {
    return { error: dbError(e) };
  }
}

/** Mot de passe provisoire lisible (sans caractères ambigus). */
function temporaryPassword() {
  const a = "abcdefghjkmnpqrstuvwxyz", A = "ABCDEFGHJKLMNPQRSTUVWXYZ", d = "23456789";
  const pick = (s: string, n: number) => Array.from({ length: n }, () => s[randomInt(s.length)]).join("");
  return `${pick(A, 1)}${pick(a, 5)}-${pick(d, 4)}-${pick(A + a, 4)}`;
}

export async function resetPasswordAction(_: Result, f: FormData): Promise<Result> {
  const auth = await actionSession("users.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  if (!UUID.safeParse(id).success) return { error: "Compte introuvable." };
  const password = temporaryPassword();
  try {
    const hash = await hashPassword(password);
    await withUser(auth.session.userId, async (c) => {
      const r = await c.query(
        "update users set password_hash = $1, sessions_valid_after = date_trunc('second', now()), updated_at = now() where id = $2", [hash, id]);
      if (!r.rowCount) throw new Error("introuvable");
      await c.query("insert into audit_logs (actor_id, action, entity, entity_id) values ($1, 'password.reset', 'user', $2)", [auth.session.userId, id]);
    });
    return { ok: true, password, message: "Mot de passe réinitialisé. Toutes les sessions de la personne sont fermées." };
  } catch (e) {
    return { error: dbError(e) };
  }
}
