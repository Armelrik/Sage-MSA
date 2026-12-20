import Constants from "expo-constants";

// Client de l'API Sage MSA (/api/v1). L'adresse vient de app.json (extra.apiUrl)
// ou de EXPO_PUBLIC_API_URL pour tester contre un serveur local.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || (Constants.expoConfig?.extra?.apiUrl as string) || "https://sage-msa.vercel.app").replace(/\/$/, "");

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setToken(t: string | null) {
  token = t;
}
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}
export const authHeader = (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {});

export class ApiError extends Error {
  constructor(message: string, public status: number, public data?: unknown) {
    super(message);
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1${path}`, {
      method: init.method ?? (init.body || init.form ? "POST" : "GET"),
      headers: { Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}), ...authHeader() },
      body: init.form ?? (init.body ? JSON.stringify(init.body) : undefined),
    });
  } catch {
    throw new ApiError("Pas de connexion internet. Réessayez.", 0);
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && token) onUnauthorized?.();
  if (!res.ok && !(data && typeof data === "object" && "ok" in data)) {
    throw new ApiError((data as { error?: string } | null)?.error ?? "Le service ne répond pas. Réessayez.", res.status, data);
  }
  return data as T;
}

/** Image privée (pièce jointe) : à charger avec l'en-tête d'authentification. */
export const authedSource = (uri: string) => ({ uri, headers: authHeader() });
