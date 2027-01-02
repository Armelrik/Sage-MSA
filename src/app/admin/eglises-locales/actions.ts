"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { actionSession, str, type ActionState } from "@/lib/admin/guard";
import { userMessage } from "@/lib/community";
import { reviewSubmission } from "@/lib/church-space";
import { deliverPending } from "@/lib/notify/deliver";

export async function reviewSubmissionAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("church.review");
  if ("error" in auth) return auth;
  const raw = str(f, "decision");
  if (raw !== "publier" && raw !== "refuser") return { error: "Choisissez « Publier » ou « Ne pas retenir »." };
  const decision = raw;
  const note = str(f, "note");
  if (decision === "refuser" && note.length < 5) return { error: "Expliquez en quelques mots pourquoi la proposition n'est pas retenue." };
  try {
    await reviewSubmission(auth.session, str(f, "id"), decision, note);
    after(() => deliverPending().catch(() => {}));
    ["/admin/eglises-locales", "/admin/mon-eglise", "/programmes", "/news", "/"].forEach((p) => revalidatePath(p));
    return { ok: true, message: decision === "publier" ? "Publié." : "Refus enregistré." };
  } catch (e) { return { error: userMessage(e) }; }
}
