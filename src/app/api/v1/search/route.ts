import { getChurches, globalSearch } from "@/lib/data";
import { ok } from "@/lib/api";
import { clipCard, eventCard, newsCard, testimonyCard } from "@/lib/api-views";
import { bookByOsis } from "@/lib/bible/books";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) return ok({ testimonies: [], clips: [], news: [], events: [], verses: [] });
  const [r, churches] = await Promise.all([globalSearch(q), getChurches()]);
  return ok({
    testimonies: r.testimonies.slice(0, 10).map((t) => testimonyCard(t, churches)),
    clips: r.clips.slice(0, 10).map(clipCard),
    news: r.news.slice(0, 10).map(newsCard),
    events: r.events.slice(0, 10).map((e) => eventCard(e, churches)),
    verses: r.verses.map((v) => ({ ...v, ref: `${bookByOsis(v.book)?.name ?? v.book} ${v.chapter}:${v.verse}` })),
  }, { cache: 300 });
}
