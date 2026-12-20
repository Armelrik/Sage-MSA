"use server";
import { getSession } from "@/lib/auth";
import { processSubmission, type SubmitState } from "@/lib/testimony-submit";

export type { SubmitState };

export async function submitTestimonyAction(raw: unknown): Promise<SubmitState> {
  return processSubmission(raw, await getSession());
}
