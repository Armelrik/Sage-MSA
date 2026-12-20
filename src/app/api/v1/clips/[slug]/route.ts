import { getChurches, getClip, getEvent, getPassageText, getSpeaker, testimoniesForClip } from "@/lib/data";
import { formatRef } from "@/lib/bible/refs";
import { fail, ok } from "@/lib/api";
import { clipDetail, speakerCard, testimonyCard } from "@/lib/api-views";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const c = await getClip((await params).slug);
  if (!c) return fail("Vidéo introuvable.", 404);
  const [speaker, event, testimonies, churches, texts] = await Promise.all([
    c.speakerId ? getSpeaker(c.speakerId) : undefined, c.eventId ? getEvent(c.eventId) : undefined, testimoniesForClip(c.id), getChurches(),
    Promise.all(c.verses.map((v) => (v.verseStart ? getPassageText("lsg", v) : null))),
  ]);
  return ok({
    ...clipDetail(c),
    speaker: speaker ? speakerCard(speaker) : null,
    event: event ? { slug: event.slug, name: event.name } : null,
    verseTexts: c.verses.map((v, i) => ({ ref: formatRef(v), refObj: v, text: texts[i] })),
    testimonies: testimonies.map((t) => testimonyCard(t, churches)),
  }, { cache: 60 });
}
