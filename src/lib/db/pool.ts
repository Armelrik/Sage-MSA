import { Pool as NeonPool } from "@neondatabase/serverless";
import pg from "pg";

/**
 * Pool PostgreSQL : pilote serverless Neon (WebSocket) pour les URL *.neon.tech,
 * pilote TCP standard sinon (base locale, CI). Les deux exposent la même API.
 */
export function createPool(connectionString: string): pg.Pool {
  const host = (() => { try { return new URL(connectionString).hostname; } catch { return ""; } })();
  if (host.endsWith(".neon.tech") || process.env.DB_DRIVER === "neon") {
    return new NeonPool({ connectionString }) as unknown as pg.Pool;
  }
  return new pg.Pool({ connectionString, max: 5 });
}

export type { PoolClient } from "pg";
