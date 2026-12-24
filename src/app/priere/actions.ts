"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { answerPrayer, createPrayer, deletePrayer, prayFor, reportPrayer, userMessage } from "@/lib/community";

export type PrayerActionState = { ok?: boolean; error?: string };

export async function createPrayerAction(_: PrayerActionState, f: FormData): Promise<PrayerActionState> {
  try {
    await createPrayer(await getSession(), { body: String(f.get("body") ?? ""), category: String(f.get("category") ?? "autre"), anonymous: f.get("anonymous") === "on" });
    revalidatePath("/priere");
    return { ok: true };
  } catch (e) {
    return { error: userMessage(e) };
  }
}

export async function prayAction(id: string): Promise<{ prayerCount?: number; error?: string }> {
  try { return { prayerCount: (await prayFor(await getSession(), id)).prayerCount }; } catch (e) { return { error: userMessage(e) }; }
}

export async function reportAction(id: string, reason: string): Promise<{ ok?: boolean; error?: string }> {
  try { await reportPrayer(await getSession(), id, reason); return { ok: true }; } catch (e) { return { error: userMessage(e) }; }
}

export async function answerAction(id: string, note: string): Promise<{ ok?: boolean; error?: string }> {
  try { await answerPrayer(await getSession(), id, note); revalidatePath("/priere"); return { ok: true }; } catch (e) { return { error: userMessage(e) }; }
}

export async function deleteAction(id: string): Promise<{ ok?: boolean; error?: string }> {
  try { await deletePrayer(await getSession(), id); revalidatePath("/priere"); return { ok: true }; } catch (e) { return { error: userMessage(e) }; }
}
