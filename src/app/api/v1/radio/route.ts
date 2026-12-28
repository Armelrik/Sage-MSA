import { abs, ok } from "@/lib/api";

export const dynamic = "force-dynamic";
import { radioNow } from "@/lib/radio-server";

/**
 * Webradio : piste à l'antenne (offset = secondes déjà diffusées) et la suite.
 * Pas de cache : la position dépend de l'heure. Les heures sont en ms (serverTime
 * permet de corriger l'horloge du téléphone).
 */
export async function GET() {
  const r = await radioNow();
  const fix = <T extends { src: string }>(t: T) => ({ ...t, src: abs(t.src)! });
  return ok({ ...r, now: r.now && fix(r.now), next: r.next.map(fix) });
}
