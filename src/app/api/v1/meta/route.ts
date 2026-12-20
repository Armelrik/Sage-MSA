import { getCategories, getChurches, getEvents, getSpeakers } from "@/lib/data";
import { BOOKS } from "@/lib/bible/books";
import { VERSIONS } from "@/lib/bible/text";
import { NOTIF_TYPES } from "@/lib/notify/prefs";
import { ok } from "@/lib/api";
import { speakerCard } from "@/lib/api-views";
import { CLIP_KIND_LABELS, EVENT_TYPE_LABELS } from "@/lib/labels";

/** Référentiels : églises, catégories, intervenants, livres et versions de la Bible. */
export async function GET() {
  const [churches, categories, speakers, events] = await Promise.all([getChurches(), getCategories(), getSpeakers(), getEvents()]);
  return ok({
    churches: churches.map((c) => ({ id: c.id, slug: c.slug, name: c.name, city: c.city, country: c.country, isMain: Boolean(c.isMain) })),
    categories,
    speakers: speakers.map(speakerCard),
    events: events.map((e) => ({ id: e.id, name: e.name, date: e.startsAt.slice(0, 10), churchId: e.churchId ?? null, speakerIds: e.speakerIds, venue: e.venue })),
    books: BOOKS.map((b) => ({ osis: b.osis, name: b.name, abbr: b.abbr, chapters: b.chapters, testament: b.testament })),
    versions: VERSIONS.filter((v) => v.licensed).map((v) => ({ code: v.code, name: v.name, short: v.short })),
    clipKinds: CLIP_KIND_LABELS,
    eventTypes: EVENT_TYPE_LABELS,
    notificationTypes: NOTIF_TYPES.map(([code, label]) => ({ code, label })),
  }, { cache: 300 });
}
