import { NextResponse } from "next/server";
import { asVisitor, hasDatabase } from "@/lib/db";

// Comptage anonyme des consultations (aucune donnée personnelle, pas d'adresse IP).
const ENTITIES = new Set(["testimony", "clip", "news", "event", "church", "speaker", "magazine"]);

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { entity?: string; key?: string } | null;
  if (!body?.entity || !ENTITIES.has(body.entity) || !body.key || !/^[a-z0-9-]{1,120}$/.test(body.key))
    return NextResponse.json({ ok: false }, { status: 400 });
  if (/bot|crawl|spider|preview/i.test(req.headers.get("user-agent") ?? "")) return NextResponse.json({ ok: true });
  if (hasDatabase()) await asVisitor((c) => c.query("insert into view_events (entity, entity_key) values ($1, $2)", [body.entity, body.key])).catch(() => {});
  return NextResponse.json({ ok: true });
}
