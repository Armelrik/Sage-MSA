import { getBooks } from "@/lib/data";
import { ok } from "@/lib/api";
import { bookCard } from "@/lib/api-views";

/** Bibliothèque Sophos : livres publiés et thèmes. */
export async function GET(req: Request) {
  const theme = new URL(req.url).searchParams.get("theme");
  const books = await getBooks();
  const themes = [...new Set(books.map((b) => b.theme).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  return ok({ themes, books: books.filter((b) => !theme || b.theme === theme).map(bookCard) }, { cache: 60 });
}
