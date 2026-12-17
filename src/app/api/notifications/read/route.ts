import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { markRead } from "@/lib/notify/server";

const body = z.object({ ids: z.union([z.literal("all"), z.array(z.string().uuid()).max(200)]) });

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.demo || !hasDatabase()) return NextResponse.json({ ok: false }, { status: 401 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  await markRead(session, parsed.data.ids);
  return NextResponse.json({ ok: true });
}
