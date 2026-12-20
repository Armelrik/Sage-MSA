import { getCategories, getChurch, getClip, getEvent, getPassageText, getSpeaker, getTestimony } from "@/lib/data";
import { formatRef } from "@/lib/bible/refs";
import { versionByCode } from "@/lib/bible/text";
import { hasDatabase } from "@/lib/db";
import { publicTestimonyPhotos } from "@/lib/storage";
import { abs, fail, ok } from "@/lib/api";
import { clipCard } from "@/lib/api-views";

const ASSOCIATION: Record<string, string> = {
  predication: "Communiqué pendant une prédication", service_prophetique: "Communiqué pendant un service prophétique",
  personnel: "Reçu ou médité personnellement", priere: "Évoqué pendant un temps de prière", a_posteriori: "Associé après l'événement", autre: "Autre",
};

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const t = await getTestimony((await params).slug);
  if (!t) return fail("Témoignage introuvable.", 404);
  const all = await Promise.all([
    t.churchId ? getChurch(t.churchId) : undefined, t.eventId ? getEvent(t.eventId) : undefined, t.speakerId ? getSpeaker(t.speakerId) : undefined,
    getCategories(), Promise.all(t.clipIds.map(getClip)), Promise.all(t.verses.map((v) => getPassageText(v.version, v))),
    hasDatabase() ? publicTestimonyPhotos(t.id).catch(() => []) : [],
  ]);
  const [church, event, speaker, categories, clips, texts, photos] = all;
  return ok({
    id: t.id, slug: t.slug, title: t.title, summary: t.summary, story: t.story, publicName: t.publicName, eventDate: t.eventDate,
    publishedAt: t.publishedAt ?? null, qualification: t.qualification,
    church: church ? { slug: church.slug, name: church.name } : null,
    event: event ? { slug: event.slug, name: event.name } : null,
    speaker: speaker ? { slug: speaker.slug, name: speaker.name } : null,
    categories: categories.filter((c) => t.categoryIds.includes(c.id)),
    verses: t.verses.map((v, i) => ({ ref: formatRef(v), refObj: { book: v.book, chapter: v.chapter, verseStart: v.verseStart, verseEnd: v.verseEnd ?? null },
      version: versionByCode(v.version).short, text: texts[i], association: ASSOCIATION[v.association] ?? "", note: v.note ?? null })),
    clips: clips.filter((c) => c !== undefined).map((c) => clipCard(c!)),
    photos: photos.map((p) => ({ url: abs(p.url), caption: p.caption })),
    shareUrl: abs(`/temoignages/${t.slug}`),
  }, { cache: 60 });
}
