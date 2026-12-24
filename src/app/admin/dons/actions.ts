"use server";
import { revalidatePath } from "next/cache";
import { actionSession, str, type ActionState } from "@/lib/admin/guard";
import { saveDonationSettings, userMessage } from "@/lib/community";

export async function saveDonationsAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("platform.configure");
  if ("error" in auth) return auth;
  try {
    await saveDonationSettings(auth.session, { url: str(f, "url"), title: str(f, "title"), message: str(f, "message"), details: str(f, "details") });
    revalidatePath("/dons");
    return { ok: true, message: "Réglages des dons enregistrés." };
  } catch (e) {
    return { error: userMessage(e) };
  }
}
