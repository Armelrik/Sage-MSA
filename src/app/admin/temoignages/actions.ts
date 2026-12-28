"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { deliverPending } from "@/lib/notify/deliver";
import { getSession } from "@/lib/auth";
import { transitionTestimony } from "@/lib/data";
import type { TestimonyStatus } from "@/lib/types";

export async function moderateAction(id: string, to: TestimonyStatus, comment: string) {
  const session = await getSession();
  if (!session) return { ok: false, error: "Non connecté" };
  const r = await transitionTestimony(session, id, to, comment);
  if (r.ok) { revalidatePath("/admin/temoignages"); revalidatePath("/temoignages"); revalidatePath("/"); }
  if (r.ok && (to === "publie" || to === "valide" || to === "rejete" || to === "complement_demande")) after(() => deliverPending().catch(() => {}));
  return r;
}

/** Mettre à la une (accueil et page Témoignages) ou retirer de la une. */
export async function featureAction(id: string, on: boolean) {
  const { featureTestimony } = await import("@/lib/data");
  const session = await getSession();
  if (!session) return { ok: false, error: "Non connecté" };
  const r = await featureTestimony(session, id, on);
  if (r.ok) { revalidatePath("/admin/temoignages"); revalidatePath("/temoignages", "layout"); revalidatePath("/"); }
  return r;
}

/** Le comité publie ou retire une photo jointe (jamais un justificatif médical, et seulement avec l'accord de l'auteur). */
export async function togglePhotoAction(mediaId: string, testimonyId: string) {
  const { can } = await import("@/lib/permissions");
  const { withUser } = await import("@/lib/db");
  const session = await getSession();
  if (!session || session.demo || !can(session.roles, "testimony.review")) return { ok: false, error: "Réservé au comité MSA." };
  try {
    const r = await withUser(session.userId, (c) => c.query(
      `update media_assets m set is_private = not m.is_private, updated_at = now()
       where m.id = $1 and m.kind = 'image' and not m.is_medical_proof
         and exists (select 1 from testimony_media tm where tm.media_id = m.id and tm.testimony_id = $2)
         and (not m.is_private or coalesce((select cr.media_usage from consent_records cr where cr.testimony_id = $2 order by cr.created_at desc limit 1), false))
       returning is_private`, [mediaId, testimonyId]));
    if (!r.rowCount) return { ok: false, error: "Impossible : justificatif médical, ou l'auteur n'a pas donné son accord pour les photos." };
    revalidatePath("/admin/temoignages");
    revalidatePath("/temoignages", "layout");
    return { ok: true, isPrivate: r.rows[0].is_private as boolean };
  } catch {
    return { ok: false, error: "Action impossible." };
  }
}
