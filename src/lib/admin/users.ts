import "server-only";
import { withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";
import type { EditorialLevel, Role } from "@/lib/permissions";

export type AdminUser = {
  id: string; email: string; name: string; createdAt: string; disabledAt: string | null; church: string | null;
  roles: Role[]; editorialLevel: EditorialLevel | null
};

const SELECT = `
  select u.id, u.email, u.created_at, u.disabled_at, coalesce(p.display_name, '') name, ch.name church,
    coalesce((select array_agg(r.code order by r.code) from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = u.id), '{}') roles,
    (select ur.editorial_level from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = u.id and r.code = 'editorial') editorial_level
  from users u left join user_profiles p on p.user_id = u.id left join churches ch on ch.id = p.church_id`;

const map = (r: Record<string, unknown>): AdminUser => ({
  id: r.id as string, email: r.email as string, name: r.name as string, createdAt: new Date(r.created_at as string).toISOString(),
  disabledAt: r.disabled_at ? new Date(r.disabled_at as string).toISOString() : null, church: (r.church as string) ?? null,
  roles: r.roles as Role[], editorialLevel: (r.editorial_level as EditorialLevel) ?? null,
});

export async function searchUsers(session: Session, q: string, role: string) {
  return withUser(session.userId, async (c) => {
    const rows = (await c.query(
      `${SELECT} where ($1 = '' or u.email ilike '%' || $1 || '%' or p.display_name ilike '%' || $1 || '%')
         and ($2 = '' or exists (select 1 from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = u.id and r.code = $2))
       order by (select count(*) from user_roles ur where ur.user_id = u.id) > 1 desc, u.created_at desc limit 100`, [q.trim(), role])).rows;
    const total = Number((await c.query("select count(*) from users")).rows[0].count);
    return { users: rows.map(map), total };
  });
}

export async function getUser(session: Session, id: string) {
  return withUser(session.userId, async (c) => {
    const r = (await c.query(`${SELECT} where u.id = $1`, [id])).rows[0];
    if (!r) return null;
    const log = (await c.query(
      `select a.action, a.data, a.created_at, coalesce(p.display_name, '—') actor from audit_logs a left join user_profiles p on p.user_id = a.actor_id
       where a.entity = 'user' and a.entity_id = $1 order by a.created_at desc limit 20`, [id])).rows;
    return { user: map(r), log };
  });
}
