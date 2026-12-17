import "server-only";
import { hasDatabase, withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";
import { defaultChannel, CHURCH_SCOPED, NOTIF_TYPES, type NotifPrefs } from "./prefs";

const real = (s: Session | null): s is Session => Boolean(s && !s.demo && hasDatabase());

export async function unreadCount(session: Session | null): Promise<number> {
  if (!real(session)) return 0;
  return withUser(session.userId, async (c) =>
    Number((await c.query("select count(*)::int as n from notifications where read_at is null")).rows[0].n));
}

export async function markRead(session: Session, ids: string[] | "all"): Promise<void> {
  await withUser(session.userId, (c) =>
    ids === "all"
      ? c.query("update notifications set read_at = now(), updated_at = now() where read_at is null")
      : c.query("update notifications set read_at = now(), updated_at = now() where read_at is null and id = any($1::uuid[])", [ids]));
}

export async function loadPrefs(session: Session): Promise<NotifPrefs> {
  return withUser(session.userId, async (c) => {
    const { rows } = await c.query("select type_code, church_id, in_app, push, email from user_notification_preferences");
    const types: NotifPrefs["types"] = {};
    let churchId: string | null = null;
    for (const [code] of NOTIF_TYPES) {
      const r = rows.find((x) => x.type_code === code);
      types[code] = r ? { inApp: r.in_app, push: r.push, email: r.email } : defaultChannel(code);
      if (r?.church_id) churchId = r.church_id;
    }
    return { churchId, types };
  });
}

export async function savePrefs(session: Session, prefs: NotifPrefs): Promise<void> {
  await withUser(session.userId, async (c) => {
    await c.query("delete from user_notification_preferences");
    const rows = NOTIF_TYPES.map(([code]) => {
      const p = prefs.types[code] ?? defaultChannel(code);
      return { type_code: code, church_id: CHURCH_SCOPED.includes(code) ? prefs.churchId : null, in_app: p.inApp, push: p.push, email: p.email };
    });
    await c.query(
      `insert into user_notification_preferences (user_id, type_code, church_id, in_app, push, email)
       select app_uid(), type_code, church_id, in_app, push, email
       from jsonb_to_recordset($1::jsonb) as x(type_code text, church_id uuid, in_app boolean, push boolean, email boolean)`,
      [JSON.stringify(rows)]);
  });
}

export async function saveDevice(session: Session, sub: { endpoint: string; keys: { p256dh: string; auth: string } }): Promise<void> {
  await withUser(session.userId, (c) => c.query(
    `insert into user_devices (user_id, kind, endpoint, keys, last_seen_at) values (app_uid(), 'web_push', $1, $2, now())
     on conflict (user_id, endpoint) do update set keys = excluded.keys, last_seen_at = now(), updated_at = now()`,
    [sub.endpoint, JSON.stringify(sub.keys)]));
}

export async function removeDevice(session: Session, endpoint: string): Promise<void> {
  await withUser(session.userId, (c) => c.query("delete from user_devices where endpoint = $1", [endpoint]));
}
