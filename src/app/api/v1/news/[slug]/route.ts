import { getArticle } from "@/lib/data";
import { abs, fail, ok } from "@/lib/api";
import { newsCard } from "@/lib/api-views";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const n = await getArticle((await params).slug);
  if (!n) return fail("Article introuvable.", 404);
  return ok({ ...newsCard(n), body: n.body, shareUrl: abs(`/news/${n.slug}`) }, { cache: 60 });
}
