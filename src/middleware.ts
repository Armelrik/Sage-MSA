import { NextResponse, type NextRequest } from "next/server";

// L'API mobile s'authentifie par jeton (jamais par cookie) : elle peut être
// appelée depuis n'importe quelle origine (application Expo, version web de test).
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-max-age": "86400",
};

export function middleware(req: NextRequest) {
  if (req.method === "OPTIONS") return new NextResponse(null, { status: 204, headers: CORS });
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
}

export const config = { matcher: ["/api/v1/:path*"] };
