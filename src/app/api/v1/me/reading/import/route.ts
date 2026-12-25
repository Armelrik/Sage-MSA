import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { fail, ok } from "@/lib/api";
import { importReads, loadReads } from "@/lib/reading-server";

export const dynamic = "force-dynamic";

/** Ajoute au compte la lecture faite sur l'appareil avant la connexion ; renvoie l'ensemble. */
export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.demo || !hasDatabase()) return fail("Non connecté.", 401);
  const raw = await req.text();
  if (raw.length > 200_000) return fail("Données trop volumineuses.", 413);
  let body: { reads?: unknown };
  try { body = JSON.parse(raw || "{}"); } catch { return fail("Données invalides.", 400); }
  await importReads(s, body.reads);
  return ok({ reads: await loadReads(s) });
}
