import { NextResponse } from "next/server";
import { runDaily, deliverPending } from "@/lib/notify/deliver";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Appelé par Vercel Cron (en-tête Authorization: Bearer $CRON_SECRET).
// ?mode=deliver : envoi seul ; par défaut : rappels du jour + envoi.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "non autorisé" }, { status: 401 });
  }
  const mode = new URL(req.url).searchParams.get("mode");
  const result = mode === "deliver" ? await deliverPending() : await runDaily();
  return NextResponse.json({ ok: true, ...result });
}
