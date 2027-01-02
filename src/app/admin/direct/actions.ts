"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { actionSession, str, type ActionState } from "@/lib/admin/guard";
import { userMessage } from "@/lib/community";
import { deleteLive, endLive, startLive, updateLive } from "@/lib/live";
import { deliverPending } from "@/lib/notify/deliver";

const refresh = () => { revalidatePath("/admin/direct"); revalidatePath("/direct"); };
const fields = (f: FormData) => ({ title: str(f, "title"), url: str(f, "url"), eventId: str(f, "eventId") });

export async function startLiveAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("media.manage");
  if ("error" in auth) return auth;
  try {
    await startLive(auth.session, fields(f));
    after(() => deliverPending().catch(() => {}));
    refresh();
    return { ok: true, message: "Le direct est lancé : bandeau affiché et membres notifiés." };
  } catch (e) { return { error: userMessage(e) }; }
}

export async function updateLiveAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("media.manage");
  if ("error" in auth) return auth;
  try { await updateLive(auth.session, str(f, "id"), fields(f)); refresh(); return { ok: true, message: "Direct mis à jour (sans nouvelle notification)." }; }
  catch (e) { return { error: userMessage(e) }; }
}

export async function endLiveAction(): Promise<ActionState> {
  const auth = await actionSession("media.manage");
  if ("error" in auth) return auth;
  try { await endLive(auth.session); refresh(); return { ok: true, message: "Direct terminé." }; } catch (e) { return { error: userMessage(e) }; }
}

export async function deleteLiveAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("media.manage");
  if ("error" in auth) return auth;
  try { await deleteLive(auth.session, str(f, "id")); refresh(); return { ok: true, redirect: "/admin/direct" }; } catch (e) { return { error: userMessage(e) }; }
}
