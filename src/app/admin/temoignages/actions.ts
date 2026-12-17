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
