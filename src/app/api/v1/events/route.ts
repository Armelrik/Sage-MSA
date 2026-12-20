import { getChurches, getEvents } from "@/lib/data";
import { ok } from "@/lib/api";
import { eventCard } from "@/lib/api-views";

export async function GET() {
  const [events, churches] = await Promise.all([getEvents(), getChurches()]);
  const now = Date.now();
  const end = (e: { endsAt?: string; startsAt: string }) => new Date(e.endsAt ?? e.startsAt).getTime();
  return ok({
    upcoming: events.filter((e) => end(e) >= now && e.status !== "annule").sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map((e) => eventCard(e, churches)),
    past: events.filter((e) => end(e) < now).map((e) => eventCard(e, churches)),
  }, { cache: 60 });
}
