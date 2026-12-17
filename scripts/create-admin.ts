// Crée (ou met à jour) un compte et lui attribue un rôle.
// Usage : DATABASE_URL=… npm run db:admin -- email@exemple.org "Nom" comite [motdepasse]
// Rôles : super_admin | comite | media | editorial | contributeur
import "./neon-proxy";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { createPool } from "../src/lib/db/pool";

async function main() {
  const [email, name, role, pwd] = process.argv.slice(2);
  if (!email || !name || !role) throw new Error('Usage : npm run db:admin -- email "Nom" role [motdepasse]');
  const password = pwd ?? randomBytes(12).toString("base64url");
  const pool = createPool(process.env.DATABASE_URL!);
  const { rows } = await pool.query(
    `insert into users (email, password_hash) values (lower($1), $2)
     on conflict (email) do update set password_hash = excluded.password_hash returning id`, [email, await bcrypt.hash(password, 12)]);
  const id = rows[0].id;
  await pool.query("insert into user_profiles (user_id, display_name) values ($1,$2) on conflict (user_id) do update set display_name = excluded.display_name", [id, name]);
  await pool.query(`insert into user_roles (user_id, role_id, editorial_level) select $1, id, case when $2 = 'editorial' then 'responsable' end from roles where code = $2 on conflict do nothing`, [id, role]);
  await pool.query(`insert into user_roles (user_id, role_id) select $1, id from roles where code = 'contributeur' on conflict do nothing`, [id]);
  console.log(`Compte ${email} (${role}) prêt.${pwd ? "" : ` Mot de passe généré : ${password}`}`);
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
