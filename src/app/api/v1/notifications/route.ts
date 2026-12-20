import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getNotifications } from "@/lib/data";
import { loadPrefs, markRead, savePrefs, unreadCount } from "@/lib/notify/server";
import { fail, ok } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session || session.demo) return fail("Non connecté.", 401);
  const [items, unread, prefs] = await Promise.all([getNotifications(session), unreadCount(session), loadPrefs(session)]);
  return ok({ unread, notifications: items, prefs });
}

const body = z.object({
  read: z.union([z.literal("all"), z.array(z.string().uuid()).max(200)]).optional(),
  prefs: z.object({
    churchId: z.string().uuid().nullable(),
    types: z.record(z.string(), z.object({ inApp: z.boolean(), push: z.boolean(), email: z.boolean() })),
  }).optional(),
});

/** Marquer comme lu et/ou enregistrer les préférences. */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.demo) return fail("Non connecté.", 401);
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Requête invalide.");
  if (parsed.data.read) await markRead(session, parsed.data.read);
  if (parsed.data.prefs) await savePrefs(session, parsed.data.prefs);
  return ok({ ok: true, unread: await unreadCount(session) });
}
