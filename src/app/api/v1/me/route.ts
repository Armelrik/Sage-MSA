import { getSession } from "@/lib/auth";
import { getMySubmissions } from "@/lib/data";
import { unreadCount } from "@/lib/notify/server";
import { STATUS_LABELS } from "@/lib/permissions";
import { fail, ok } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  const [subs, unread] = await Promise.all([getMySubmissions(session), unreadCount(session)]);
  return ok({
    user: { id: session.userId, name: session.name, roles: session.roles },
    unread,
    submissions: subs.map((t) => ({ id: t.id, slug: t.slug, title: t.title, status: t.status, statusLabel: STATUS_LABELS[t.status], submittedAt: t.submittedAt ?? null })),
  });
}
