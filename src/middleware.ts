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
  // Le cookie de session du site n'est jamais pris en compte ici : seul le jeton
  // Bearer authentifie, ce qui empêche toute requête intersite (CSRF) d'agir au
  // nom d'un visiteur connecté au site.
  const headers = new Headers(req.headers);
  headers.delete("cookie");
  const res = NextResponse.next({ request: { headers } });
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
}

export const config = { matcher: ["/api/v1/:path*"] };
