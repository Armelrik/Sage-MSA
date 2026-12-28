import { NextResponse } from "next/server";
import { asVisitor, hasDatabase } from "@/lib/db";

// Fréquentation anonyme : identifiant aléatoire du jour (renouvelé chaque jour par le
// navigateur), page vue, type d'appareil et site d'origine. Ni IP, ni compte, ni cookie.
const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp|telegram/i;

function device(ua: string, app: boolean) {
  if (app) return "application";
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablette";
  if (/mobi|iphone|android/i.test(ua)) return "mobile";
  return "ordinateur";
}

function source(ref: unknown, self: string) {
  if (typeof ref !== "string" || !ref) return "direct";
  try {
    const h = new URL(ref).hostname.replace(/^www\./, "").toLowerCase();
    if (!h || h === self) return "direct";
    if (/(^|\.)google\./.test(h)) return "Google";
    if (/facebook\.com$|fb\.com$|fb\.me$/.test(h)) return "Facebook";
    if (/whatsapp|wa\.me$/.test(h)) return "WhatsApp";
    if (/instagram\.com$/.test(h)) return "Instagram";
    if (/youtube\.com$|youtu\.be$/.test(h)) return "YouTube";
    if (/(^|\.)t\.co$|twitter\.com$|x\.com$/.test(h)) return "X (Twitter)";
    if (/tiktok\.com$/.test(h)) return "TikTok";
    if (/bing\.com$/.test(h)) return "Bing";
    return h.slice(0, 100);
  } catch { return "direct"; }
}

export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (BOT.test(ua)) return new NextResponse(null, { status: 204 });
  const b = (await req.json().catch(() => null)) as { v?: string; p?: string; r?: string; app?: boolean } | null;
  const path = typeof b?.p === "string" ? b.p.split(/[?#]/)[0].slice(0, 200) : "";
  if (!b || typeof b.v !== "string" || !/^[0-9a-f]{16}$/.test(b.v) || !path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api"))
    return new NextResponse(null, { status: 204 });
  const self = new URL(req.url).hostname.replace(/^www\./, "");
  if (hasDatabase())
    await asVisitor((c) => c.query("select record_visit($1, $2, $3, $4)", [b.v, path, device(ua, b.app === true), source(b.r, self)])).catch(() => {});
  return new NextResponse(null, { status: 204 });
}
