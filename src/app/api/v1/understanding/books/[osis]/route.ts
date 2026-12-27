import { fail, ok } from "@/lib/api";
import { bookSheetView } from "@/lib/teaching/views";

/** Fiche d'un livre (osis : Gen, Exod, John…). sheet = null si la fiche n'est pas encore publiée. */
export async function GET(_: Request, { params }: { params: Promise<{ osis: string }> }) {
  const v = await bookSheetView((await params).osis);
  return v ? ok(v, { cache: 300 }) : fail("Livre inconnu.", 404);
}
