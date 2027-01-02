"use server";
import { revalidatePath } from "next/cache";
import { actionSession, gmt, str, type ActionState } from "@/lib/admin/guard";
import { userMessage } from "@/lib/community";
import { deleteQuestion, moderateAnswer, saveQuestion } from "@/lib/lessons";

const refresh = () => { revalidatePath("/admin/lecons"); revalidatePath("/lecons", "layout"); revalidatePath("/"); };

export async function saveQuestionAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("lessons.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id") || null;
  try {
    const newId = await saveQuestion(auth.session, id, {
      title: str(f, "title"), context: str(f, "context"), eventId: str(f, "eventId"), clipId: str(f, "clipId"),
      opensAt: gmt(str(f, "opensAt")) ?? "", closesAt: gmt(str(f, "closesAt")) ?? "",
      status: str(f, "publish") === "1" ? "publie" : str(f, "status") === "publie" ? "publie" : "brouillon",
    });
    refresh();
    return id ? { ok: true, message: "Question enregistrée." } : { ok: true, redirect: `/admin/lecons/${newId}?cree=1` };
  } catch (e) { return { error: userMessage(e) }; }
}

export async function deleteQuestionAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("lessons.manage");
  if ("error" in auth) return auth;
  try { await deleteQuestion(auth.session, str(f, "id")); refresh(); return { ok: true, redirect: "/admin/lecons" }; } catch (e) { return { error: userMessage(e) }; }
}

export async function moderateAnswerAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("lessons.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id"), action = str(f, "action");
  try {
    await moderateAnswer(auth.session, id, action === "publier" ? "publier" : "masquer");
    refresh();
    return { ok: true, message: action === "publier" ? "Réponse rétablie." : "Réponse masquée." };
  } catch (e) { return { error: userMessage(e) }; }
}
