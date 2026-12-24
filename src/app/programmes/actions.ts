"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { registerForEvent, unregisterFromEvent, userMessage } from "@/lib/community";
import { getEvent } from "@/lib/data";

export type RegisterState = { ok?: boolean; error?: string; registered?: boolean };

export async function registerAction(_: RegisterState, f: FormData): Promise<RegisterState> {
  const e = await getEvent(String(f.get("slug") ?? ""));
  if (!e) return { error: "Programme introuvable." };
  try {
    if (f.get("intent") === "annuler") {
      await unregisterFromEvent(await getSession(), e.id);
      revalidatePath(`/programmes/${e.slug}`);
      return { ok: true, registered: false };
    }
    await registerForEvent(await getSession(), e.id, { seats: f.get("seats"), phone: String(f.get("phone") ?? "") });
    revalidatePath(`/programmes/${e.slug}`);
    return { ok: true, registered: true };
  } catch (err) {
    return { error: userMessage(err, "L'inscription a échoué. Réessayez.") };
  }
}
