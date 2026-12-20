import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { hasDatabase, withUser } from "@/lib/db";
import type { EditorialLevel, Role } from "@/lib/permissions";

export type Session = {
  userId: string;
  name: string;
  roles: Role[];
  editorialLevel?: EditorialLevel;
  demo?: boolean;
};

const COOKIE = "sage_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production" && hasDatabase()) {
    throw new Error("AUTH_SECRET doit être défini en production");
  }
  return new TextEncoder().encode(s ?? "sage-msa-demo-secret-ne-pas-utiliser-en-production");
}

/** Jeton signé (cookie du site, ou en-tête Authorization de l'application mobile). */
export async function signSession(session: Session): Promise<string> {
  const { userId, name, roles, editorialLevel, demo } = session;
  return new SignJWT({ userId, name, roles, editorialLevel, demo })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
}

export async function createSession(session: Session): Promise<void> {
  const token = await signSession(session);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

/**
 * Session courante. Avec la base, le compte est relu à chaque requête :
 * rôles à jour, compte désactivé ou sessions révoquées → déconnexion immédiate.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const bearer = (await headers()).get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  const token = (await cookies()).get(COOKIE)?.value ?? bearer;
  if (!token) return null;
  let payload: Session & { iat?: number };
  try {
    payload = (await jwtVerify(token, secret())).payload as unknown as Session & { iat?: number };
  } catch {
    return null;
  }
  if (payload.demo || !hasDatabase()) return payload;
  try {
    const row = await withUser(null, async (db) => (await db.query("select * from auth_session($1)", [payload.userId])).rows[0]);
    if (!row || row.disabled) return null;
    if (row.valid_after && (payload.iat ?? 0) * 1000 < new Date(row.valid_after).getTime()) return null;
    const roles = row.roles as { code: Role; level: EditorialLevel | null }[];
    return {
      userId: payload.userId,
      name: row.display_name as string,
      roles: roles.map((r) => r.code),
      editorialLevel: roles.find((r) => r.level)?.level ?? undefined,
    };
  } catch {
    return null;
  }
});

export async function destroySession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyCredentials(email: string, password: string): Promise<Session | null> {
  if (!hasDatabase()) return null;
  return withUser(null, async (db) => {
    const { rows } = await db.query("select * from auth_lookup($1)", [email]);
    const user = rows[0] as { id: string; password_hash: string; disabled: boolean } | undefined;
    // Comparaison effectuée même si l'utilisateur n'existe pas (temps constant approximatif)
    const ok = await bcrypt.compare(password, user?.password_hash ?? "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv");
    if (!user || !ok || user.disabled) return null;
    return loadSession(db, user.id);
  });
}

export async function registerUser(input: { email: string; password: string; name: string; churchId: string | null }): Promise<Session> {
  const hash = await hashPassword(input.password);
  return withUser(null, async (db) => {
    const { rows } = await db.query("select auth_register($1, $2, $3, $4) as id", [input.email, hash, input.name, input.churchId]);
    return loadSession(db, rows[0].id as string, input.name);
  });
}

async function loadSession(db: import("pg").PoolClient, userId: string, name?: string): Promise<Session> {
  const { rows } = await db.query("select * from auth_roles($1)", [userId]);
  let displayName = name;
  if (!displayName) {
    await db.query("select set_config('app.user_id', $1, true)", [userId]);
    const p = await db.query("select display_name from user_profiles where user_id = $1", [userId]);
    displayName = (p.rows[0]?.display_name as string) ?? "Membre";
  }
  return {
    userId,
    name: displayName,
    roles: rows.map((r) => r.code as Role),
    editorialLevel: (rows.find((r) => r.editorial_level)?.editorial_level as EditorialLevel) ?? undefined,
  };
}

/** Comptes de démonstration (uniquement sans base de données). */
export const DEMO_ACCOUNTS: { role: Role; name: string }[] = [
  { role: "contributeur", name: "Membre (contributeur)" },
  { role: "comite", name: "Comité MSA" },
  { role: "media", name: "Responsable média" },
  { role: "editorial", name: "Équipe éditoriale" },
  { role: "super_admin", name: "Super administrateur" },
];
