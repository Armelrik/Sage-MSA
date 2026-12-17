import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { loadPrefs, savePrefs } from "@/lib/notify/server";
import { prefsSchema } from "@/lib/notify/prefs";

async function user() {
  const session = await getSession();
  return session && !session.demo && hasDatabase() ? session : null;
}

export async function GET() {
  const session = await user();
  if (!session) return NextResponse.json({ error: "non connecté" }, { status: 401 });
  return NextResponse.json(await loadPrefs(session));
}

export async function PUT(req: Request) {
  const session = await user();
  if (!session) return NextResponse.json({ error: "non connecté" }, { status: 401 });
  const parsed = prefsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "préférences invalides" }, { status: 400 });
  await savePrefs(session, parsed.data);
  return NextResponse.json({ ok: true });
}
