// Applique les migrations SQL de db/migrations dans l'ordre (idempotent).
// Usage : DATABASE_URL=postgres://… npm run db:migrate
import "./neon-proxy";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createPool } from "../src/lib/db/pool";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manquant");
  const pool = createPool(url);
  const c = await pool.connect();
  try {
    await c.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
    const done = new Set((await c.query("select name from schema_migrations")).rows.map((r) => r.name));
    const dir = path.join(process.cwd(), "db/migrations");
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
      if (done.has(file)) continue;
      console.log(`→ ${file}`);
      await c.query("begin");
      try {
        await c.query(readFileSync(path.join(dir, file), "utf8"));
        await c.query("insert into schema_migrations (name) values ($1)", [file]);
        await c.query("commit");
      } catch (e) {
        await c.query("rollback");
        throw e;
      }
    }
    console.log("Migrations à jour.");
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
