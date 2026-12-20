import { clipsForPassage, getChapter, testimoniesForPassage, getChurches } from "@/lib/data";
import { bookByOsis } from "@/lib/bible/books";
import { versionByCode } from "@/lib/bible/text";
import { fail, ok } from "@/lib/api";
import { clipCard, testimonyCard } from "@/lib/api-views";

export async function GET(_: Request, { params }: { params: Promise<{ version: string; book: string; chapter: string }> }) {
  const p = await params;
  const book = bookByOsis(p.book);
  const chapter = Number(p.chapter);
  if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters) return fail("Chapitre introuvable.", 404);
  const version = versionByCode(p.version);
  const [{ verses, complete }, testimonies, clips, churches] = await Promise.all([
    getChapter(version.code, book.osis, chapter), testimoniesForPassage(book.osis, chapter), clipsForPassage(book.osis, chapter), getChurches(),
  ]);
  return ok({
    version: { code: version.code, name: version.name, short: version.short },
    book: { osis: book.osis, name: book.name, chapters: book.chapters }, chapter, complete, verses,
    testimonies: testimonies.map((t) => testimonyCard(t, churches)),
    clips: clips.map(clipCard),
  }, { cache: 3600 });
}
