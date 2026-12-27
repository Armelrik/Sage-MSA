import { fail, ok } from "@/lib/api";
import { groupView } from "@/lib/teaching/views";

/** Un groupe de livres et ses fiches. */
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const v = await groupView((await params).key);
  return v ? ok(v, { cache: 300 }) : fail("Groupe inconnu.", 404);
}
