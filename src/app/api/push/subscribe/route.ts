import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { removeDevice, saveDevice } from "@/lib/notify/server";

const sub = z.object({
  endpoint: z.string().url().max(1000).refine((u) => u.startsWith("https://"), { message: "https requis" }),
  keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
});

async function user() {
  const session = await getSession();
  return session && !session.demo && hasDatabase() ? session : null;
}

export async function POST(req: Request) {
  const session = await user();
  if (!session) return NextResponse.json({ error: "non connecté" }, { status: 401 });
  const parsed = sub.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "abonnement invalide" }, { status: 400 });
  await saveDevice(session, parsed.data);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const session = await user();
  if (!session) return NextResponse.json({ error: "non connecté" }, { status: 401 });
  const parsed = z.object({ endpoint: z.string().max(1000) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "requête invalide" }, { status: 400 });
  await removeDevice(session, parsed.data.endpoint);
  return NextResponse.json({ ok: true });
}
