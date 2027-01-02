"use server";
import { revalidatePath } from "next/cache";
import { actionSession, str, type ActionState } from "@/lib/admin/guard";
import { deletePrayer, moderatePrayer, userMessage } from "@/lib/community";

export async function moderatePrayerAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("prayer.moderate");
  if ("error" in auth) return auth;
  const id = str(f, "id"), action = str(f, "action");
  if (!["publier", "masquer", "supprimer"].includes(action)) return { error: "Action inconnue." };
  try {
    if (action === "supprimer") await deletePrayer(auth.session, id);
    else await moderatePrayer(auth.session, id, action === "publier" ? "publier" : "masquer");
    revalidatePath("/admin/priere");
    revalidatePath("/priere");
    return { ok: true, message: action === "publier" ? "Sujet rétabli." : action === "supprimer" ? "Sujet supprimé." : "Sujet masqué." };
  } catch (e) {
    return { error: userMessage(e) };
  }
}
