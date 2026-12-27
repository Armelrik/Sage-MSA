import { ok } from "@/lib/api";
import { overviewView } from "@/lib/teaching/views";

/** « Comprendre la Bible » : niveaux, Bible entière, Testaments, groupes, parcours, charte. */
export async function GET() {
  return ok(await overviewView(), { cache: 300 });
}
