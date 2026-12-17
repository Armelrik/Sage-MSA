import "server-only";
import type { Pool, PoolClient } from "pg";
import { createPool } from "./pool";

// Accès à Neon. Sans DATABASE_URL, l'application fonctionne avec les données
// de démonstration (src/lib/data/seed.ts).

let pool: Pool | null = null;

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function getPool(): Pool {
  if (!pool) pool = createPool(process.env.DATABASE_URL!);
  return pool;
}

/**
 * Exécute `fn` dans une transaction soumise à la RLS : le rôle `sage_app`
 * est endossé et `app.user_id` positionné (null pour un visiteur).
 */
export async function withUser<T>(userId: string | null, fn: (db: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    await client.query("set local role sage_app");
    await client.query("select set_config('app.user_id', $1, true)", [userId ?? ""]);
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/** Lecture publique (visiteur anonyme). */
export function asVisitor<T>(fn: (db: PoolClient) => Promise<T>): Promise<T> {
  return withUser(null, fn);
}

/**
 * Transaction avec le rôle de connexion (sans RLS) — réservé aux tâches
 * serveur internes (cron d'envoi) qui appellent des fonctions SECURITY DEFINER.
 */
export async function withSystem<T>(fn: (db: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
