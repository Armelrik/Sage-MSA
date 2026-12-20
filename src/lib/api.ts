import "server-only";
import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/format";

// Utilitaires de l'API JSON utilisée par l'application mobile (/api/v1).
// Authentification : en-tête « Authorization: Bearer <jeton> » (voir getSession).

export function ok(data: unknown, init: { status?: number; cache?: number } = {}) {
  return NextResponse.json(data, {
    status: init.status ?? 200,
    headers: { "cache-control": init.cache ? `public, s-maxage=${init.cache}, stale-while-revalidate=${init.cache * 5}` : "private, no-store" },
  });
}

export function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status, headers: { "cache-control": "no-store" } });
}

/** URL absolue pour les images et liens relatifs du site. */
export function abs(url?: string | null): string | undefined {
  if (!url) return undefined;
  return url.startsWith("/") ? `${SITE_URL.replace(/\/$/, "")}${url}` : url;
}
