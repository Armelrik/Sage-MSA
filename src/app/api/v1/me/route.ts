import { deleteAccount, getSession } from "@/lib/auth";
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

/** Suppression définitive du compte connecté (mot de passe requis). */
export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  if (typeof body?.password !== "string" || !body.password) return fail("Mot de passe requis.");
  const r = await deleteAccount(session, body.password);
  return "error" in r ? fail(r.error, r.error === "Mot de passe incorrect." ? 403 : 400) : ok({ ok: true });
}
