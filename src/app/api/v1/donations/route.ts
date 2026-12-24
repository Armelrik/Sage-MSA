import { ok } from "@/lib/api";
import { getDonationSettings } from "@/lib/community";

/** Lien vers la plateforme de dons de la MSA (ouvert dans le navigateur). */
export async function GET() {
  return ok(await getDonationSettings(), { cache: 300 });
}
