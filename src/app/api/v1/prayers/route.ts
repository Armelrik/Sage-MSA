import { getSession } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { createPrayer, listPrayers, userMessage, type PrayerFilter } from "@/lib/community";
import { prayerView } from "@/lib/api-views";
import { PRAYER_CATEGORY_LABELS, toOptions } from "@/lib/labels";

// Sujets de prière : réservés aux membres connectés.
export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return fail("Connectez-vous pour voir les sujets de prière.", 401);
  const u = new URL(req.url).searchParams;
  const prayers = await listPrayers(session, {
    scope: (u.get("scope") as PrayerFilter["scope"]) ?? "tous", category: u.get("category") ?? undefined, before: u.get("before") ?? undefined,
  });
  return ok({ categories: toOptions(PRAYER_CATEGORY_LABELS), prayers: prayers.map(prayerView) });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return fail("Connectez-vous pour partager un sujet de prière.", 401);
  try {
    return ok({ prayer: prayerView(await createPrayer(session, await req.json().catch(() => null))) }, { status: 201 });
  } catch (e) {
    return fail(userMessage(e));
  }
}
