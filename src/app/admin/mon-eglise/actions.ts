"use server";
import { revalidatePath } from "next/cache";
import { actionSession, str, type ActionState } from "@/lib/admin/guard";
import { userMessage } from "@/lib/community";
import { saveSubmission, withdrawSubmission } from "@/lib/church-space";

export async function saveSubmissionAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("church.submit");
  if ("error" in auth) return auth;
  const id = str(f, "id") || null;
  try {
    await saveSubmission(auth.session, id, {
      kind: str(f, "kind"), churchId: str(f, "churchId"), title: str(f, "title"), subtitle: str(f, "subtitle"), body: str(f, "body"),
      eventType: str(f, "eventType"), startsAt: str(f, "startsAt"), endsAt: str(f, "endsAt"), venue: str(f, "venue"), city: str(f, "city"),
    });
    revalidatePath("/admin/mon-eglise");
    return { ok: true, redirect: "/admin/mon-eglise?envoye=1" };
  } catch (e) { return { error: userMessage(e) }; }
}

export async function withdrawSubmissionAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("church.submit");
  if ("error" in auth) return auth;
  try { await withdrawSubmission(auth.session, str(f, "id")); revalidatePath("/admin/mon-eglise"); return { ok: true, redirect: "/admin/mon-eglise" }; }
  catch (e) { return { error: userMessage(e) }; }
}
