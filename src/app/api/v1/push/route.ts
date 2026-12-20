import { z } from "zod";
import { getSession } from "@/lib/auth";
import { withUser } from "@/lib/db";
import { fail, ok } from "@/lib/api";

// Jeton Expo de l'appareil (ExponentPushToken[...]) pour les notifications Android et iOS.
const body = z.object({ token: z.string().regex(/^Expo(nent)?PushToken\[[\w-]+\]$/), platform: z.enum(["android", "ios"]).optional() });

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.demo) return fail("Non connecté.", 401);
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Jeton invalide.");
  await withUser(session.userId, async (c) => {
    // Un appareil n'appartient qu'au dernier compte connecté dessus.
    await c.query("select release_expo_token($1)", [parsed.data.token]);
    await c.query(
      `insert into user_devices (user_id, kind, endpoint, keys, last_seen_at) values (app_uid(), 'expo', $1, $2, now())
       on conflict (user_id, endpoint) do update set keys = excluded.keys, last_seen_at = now(), updated_at = now()`,
      [parsed.data.token, JSON.stringify({ platform: parsed.data.platform ?? null })]);
  });
  return ok({ ok: true });
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session || session.demo) return fail("Non connecté.", 401);
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Jeton invalide.");
  await withUser(session.userId, (c) => c.query("delete from user_devices where kind = 'expo' and endpoint = $1", [parsed.data.token]));
  return ok({ ok: true });
}
