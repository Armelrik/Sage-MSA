import { getNews, NEWS_CATEGORIES } from "@/lib/data";
import { ok } from "@/lib/api";
import { newsCard } from "@/lib/api-views";

export async function GET(req: Request) {
  const cat = new URL(req.url).searchParams.get("category");
  const news = (await getNews()).filter((n) => !cat || n.category === cat);
  return ok({ categories: NEWS_CATEGORIES, news: news.map(newsCard) }, { cache: 60 });
}
