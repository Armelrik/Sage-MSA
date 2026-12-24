import { getSession } from "@/lib/auth";
import { getChurches, getEvents } from "@/lib/data";
import { fail, ok } from "@/lib/api";
import { myRegisteredEventIds } from "@/lib/community";
import { eventCard } from "@/lib/api-views";

/** Programmes à venir auxquels l'utilisateur est inscrit (rappels locaux de l'application). */
export async function GET() {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  const [ids, events, churches] = await Promise.all([myRegisteredEventIds(session), getEvents(), getChurches()]);
  const now = Date.now();
  return ok({
    events: events.filter((e) => ids.includes(e.id) && new Date(e.endsAt ?? e.startsAt).getTime() >= now)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map((e) => eventCard(e, churches)),
  });
}
