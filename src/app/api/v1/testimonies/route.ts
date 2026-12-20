import { getSession } from "@/lib/auth";
import { getChurches, getTestimonies } from "@/lib/data";
import { processSubmission } from "@/lib/testimony-submit";
import { fail, ok } from "@/lib/api";
import { testimonyCard } from "@/lib/api-views";

export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const [list, churches] = await Promise.all([
    getTestimonies({ q: u.get("q")?.slice(0, 100) || undefined, category: u.get("category") || undefined, church: u.get("church") || undefined }),
    getChurches(),
  ]);
  return ok({ testimonies: list.map((t) => testimonyCard(t, churches)) }, { cache: 60 });
}

/** Soumission d'un témoignage depuis l'application (mêmes règles que le site). */
export async function POST(req: Request) {
  const raw = await req.json().catch(() => null);
  if (!raw || typeof raw !== "object") return fail("Requête invalide.");
  const session = await getSession();
  if (!session) return fail("Connectez-vous pour soumettre votre témoignage.", 401);
  const r = await processSubmission(raw, session);
  return ok(r, { status: r.ok ? 201 : 422 });
}
