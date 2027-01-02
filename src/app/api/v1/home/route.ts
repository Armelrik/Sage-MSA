import { listQuestions } from "@/lib/lessons";
import { currentLive } from "@/lib/live";
import { featuredTestimony, getBooks, getChurches, getClips, getFeaturedEvent, getMagazine, getNews, getPassageText, getPublishedTestimonies, getUpcomingEvents } from "@/lib/data";
import { meditationOfDay, verseOfDay } from "@/lib/daily";
import { formatRef } from "@/lib/bible/refs";
import { ok, abs } from "@/lib/api";
import { bookCard, clipCard, eventCard, newsCard, testimonyCard } from "@/lib/api-views";

export async function GET() {
  const [featured, upcoming, clips, testimonies, news, magazine, churches, books] = await Promise.all([
    getFeaturedEvent(), getUpcomingEvents(), getClips(), getPublishedTestimonies(), getNews(), getMagazine(), getChurches(), getBooks(),
  ]);
  const vod = verseOfDay();
  const med = meditationOfDay();
  const [vodText, medText] = await Promise.all([getPassageText("lsg", vod), getPassageText("lsg", med)]);
  const star = featuredTestimony(testimonies);
  const [lessons, live] = await Promise.all([listQuestions(null, 5).catch(() => []), currentLive()]);
  const lesson = lessons.find((q) => q.open);
  const featuredClip = clips.find((c) => c.eventId === featured?.id) ?? clips[0];
  return ok({
    verseOfDay: { ref: formatRef(vod), refObj: vod, text: vodText },
    meditation: { ref: formatRef(med), refObj: med, text: medText },
    featuredEvent: featured ? eventCard(featured, churches) : null,
    featuredClip: featuredClip ? clipCard(featuredClip) : null,
    upcoming: upcoming.slice(0, 5).map((e) => eventCard(e, churches)),
    clips: clips.filter((c) => c.id !== featuredClip?.id).slice(0, 8).map(clipCard),
    featuredTestimony: star ? testimonyCard(star, churches) : null,
    testimonies: testimonies.filter((t) => t.id !== star?.id).slice(0, 6).map((t) => testimonyCard(t, churches)),
    testimonyCount: testimonies.length,
    live,
    lesson: lesson ? { id: lesson.id, title: lesson.title, answerCount: lesson.answerCount, closesAt: lesson.closesAt } : null,
    news: news.slice(0, 4).map(newsCard),
    books: books.slice(0, 8).map(bookCard),
    magazine: magazine[0] ? { ...magazine[0], cover: abs(magazine[0].cover) ?? null, url: abs(magazine[0].url) } : null,
  }, { cache: 30 });
}
