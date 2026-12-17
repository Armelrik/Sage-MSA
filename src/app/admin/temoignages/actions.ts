"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { transitionTestimony } from "@/lib/data";
import type { TestimonyStatus } from "@/lib/types";

export async function moderateAction(id: string, to: TestimonyStatus, comment: string) {
  const session = await getSession();
  if (!session) return { ok: false, error: "Non connecté" };
  const r = await transitionTestimony(session, id, to, comment);
  if (r.ok) { revalidatePath("/admin/temoignages"); revalidatePath("/temoignages"); revalidatePath("/"); }
  return r;
}
