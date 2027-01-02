"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { userMessage } from "@/lib/community";
import { deleteAnswer, reportAnswer, saveAnswer, setLeaderboardVisibility, vote } from "@/lib/lessons";

export type AnswerState = { ok?: boolean; error?: string };

export async function saveAnswerAction(questionId: string, _: AnswerState, f: FormData): Promise<AnswerState> {
  try {
    await saveAnswer(await getSession(), questionId, { body: String(f.get("body") ?? "") });
    revalidatePath("/lecons", "layout");
    return { ok: true };
  } catch (e) { return { error: userMessage(e) }; }
}

export async function voteAction(answerId: string, on: boolean): Promise<{ voteCount?: number; error?: string }> {
  try { return { voteCount: (await vote(await getSession(), answerId, on)).voteCount }; } catch (e) { return { error: userMessage(e) }; }
}

export async function reportAnswerAction(id: string, reason: string): Promise<{ ok?: boolean; error?: string }> {
  try { await reportAnswer(await getSession(), id, reason); return { ok: true }; } catch (e) { return { error: userMessage(e) }; }
}

export async function deleteAnswerAction(id: string): Promise<{ ok?: boolean; error?: string }> {
  try { await deleteAnswer(await getSession(), id); revalidatePath("/lecons", "layout"); return { ok: true }; } catch (e) { return { error: userMessage(e) }; }
}

export async function leaderboardVisibilityAction(visible: boolean): Promise<{ ok?: boolean; error?: string }> {
  try { await setLeaderboardVisibility(await getSession(), visible); revalidatePath("/lecons", "layout"); return { ok: true }; } catch (e) { return { error: userMessage(e) }; }
}
