import { getBook, getBooks } from "@/lib/data";
import { fail, ok } from "@/lib/api";
import { bookCard, bookDetail } from "@/lib/api-views";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const b = await getBook((await params).slug);
  if (!b) return fail("Livre introuvable.", 404);
  const others = (await getBooks()).filter((x) => x.id !== b.id).slice(0, 6).map(bookCard);
  return ok({ ...bookDetail(b), others }, { cache: 60 });
}
