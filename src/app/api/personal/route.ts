import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { loadPersonal, savePersonal, storeSchema } from "@/lib/personal-server";

export const dynamic = "force-dynamic";

async function account() {
  const session = await getSession();
  return session && !session.demo && hasDatabase() ? session : null;
}

export async function GET() {
  const session = await account();
  if (!session) return NextResponse.json({ sync: false }, { status: 401 });
  return NextResponse.json({ sync: true, userId: session.userId, store: await loadPersonal(session.userId) });
}

export async function PUT(req: Request) {
  const session = await account();
  if (!session) return NextResponse.json({ sync: false }, { status: 401 });
  const raw = await req.text();
  if (raw.length > 5_000_000) return NextResponse.json({ error: "Données trop volumineuses" }, { status: 413 });
  const parsed = storeSchema.safeParse(JSON.parse(raw || "{}"));
  if (!parsed.success) return NextResponse.json({ error: "Données invalides", issue: parsed.error.issues[0] }, { status: 400 });
  await savePersonal(session.userId, parsed.data);
  return NextResponse.json({ ok: true, savedAt: new Date().toISOString() });
}
