import { NextResponse } from "next/server";
import { hasDatabase, asVisitor } from "@/lib/db";

// Comptage anonyme des partages (aucune donnée personnelle).
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { entity?: string; key?: string } | null;
  if (!body?.entity || !body.key || body.key.length > 100) return NextResponse.json({ ok: false }, { status: 400 });
  if (hasDatabase()) await asVisitor((c) => c.query("insert into share_events (entity, entity_key) values ($1, $2)", [body.entity, body.key])).catch(() => {});
  return NextResponse.json({ ok: true });
}
