import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, setToken, setUnauthorizedHandler } from "./api";
import { getItem, setItem } from "./storage";
import { unregisterPush } from "./push";

type User = { id: string; name: string; roles: string[] };
type AuthState = {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { name: string; email: string; password: string; churchId: string | null }) => Promise<void>;
  logout: () => Promise<void>;
};

const TOKEN = "sage-msa.token";
const USER = "sage-msa.user";
const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const qc = useQueryClient();

  const save = useCallback(async (token: string | null, u: User | null) => {
    setToken(token);
    setUser(u);
    await setItem(TOKEN, token);
    await setItem(USER, u ? JSON.stringify(u) : null);
    qc.invalidateQueries();
  }, [qc]);

  useEffect(() => {
    (async () => {
      const [t, u] = await Promise.all([getItem(TOKEN), getItem(USER)]);
      if (t && u) {
        setToken(t);
        setUser(JSON.parse(u));
      }
      setReady(true);
    })();
    // Jeton expiré, compte suspendu ou mot de passe changé : retour à l'état déconnecté.
    setUnauthorizedHandler(() => void save(null, null));
  }, [save]);

  const value = useMemo<AuthState>(() => ({
    user,
    ready,
    async login(email, password) {
      const r = await api<{ token: string; user: User }>("/auth/login", { body: { email, password } });
      await save(r.token, r.user);
    },
    async register(input) {
      const r = await api<{ token: string; user: User }>("/auth/register", { body: input });
      await save(r.token, r.user);
    },
    async logout() {
      await unregisterPush().catch(() => {});
      await save(null, null);
    },
  }), [user, ready, save]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth hors de AuthProvider");
  return v;
}
