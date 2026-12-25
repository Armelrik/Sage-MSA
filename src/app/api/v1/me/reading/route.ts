import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { fail, ok } from "@/lib/api";
import { loadReads, ReadError, setChapterRead } from "@/lib/reading-server";

export const dynamic = "force-dynamic";

const member = async () => { const s = await getSession(); return s && !s.demo && hasDatabase() ? s : null; };

/** Chapitres lus, par traduction : { reads: { lsg: { John: [1, 2, 3] } } } */
export async function GET() {
  const s = await member();
  if (!s) return fail("Non connecté.", 401);
  return ok({ reads: await loadReads(s) });
}

/** Marque (read: true) ou démarque (read: false) un chapitre. */
export async function POST(req: Request) {
  const s = await member();
  if (!s) return fail("Non connecté.", 401);
  const body = await req.json().catch(() => ({}));
  try {
    await setChapterRead(s, body);
    return ok({ ok: true });
  } catch (e) {
    if (e instanceof ReadError) return fail(e.message, 400);
    throw e;
  }
}
