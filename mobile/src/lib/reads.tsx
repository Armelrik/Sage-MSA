import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "./api";
import { useAuth } from "./auth";
import { loadDraft, saveDraft } from "./storage";

// Chapitres lus, par traduction : version → livre OSIS → chapitres.
// Visiteur : gardés sur le téléphone. Membre : dans le compte (synchronisés avec le site) ;
// la lecture faite avant la connexion y est ajoutée.
export type ReadMap = Record<string, Record<string, number[]>>;

/** Mêmes couleurs que sur le site. */
export const READ_COLORS: Record<string, string> = {
  lsg: "#2454B5", martin: "#7043B5", darby: "#0F8A5F", kjf: "#C98A0B", neg: "#C2417A", s21: "#0E7C93",
};
export const readColor = (v: string) => READ_COLORS[v] ?? "#64748B";

export function withRead(m: ReadMap, version: string, osis: string, chapter: number, read: boolean): ReadMap {
  const cur = new Set(m[version]?.[osis] ?? []);
  if (read) cur.add(chapter); else cur.delete(chapter);
  const books = { ...(m[version] ?? {}), [osis]: [...cur].sort((a, b) => a - b) };
  if (!books[osis].length) delete books[osis];
  const next = { ...m, [version]: books };
  if (!Object.keys(books).length) delete next[version];
  return next;
}
export const readIn = (m: ReadMap, osis: string, chapter: number) => Object.keys(m).filter((v) => m[v][osis]?.includes(chapter));

const FILE = "bible-reads";
type Ctx = { map: ReadMap; synced: boolean; ready: boolean; mark: (version: string, osis: string, chapter: number, read: boolean) => void };
const ReadsContext = createContext<Ctx>({ map: {}, synced: false, ready: false, mark: () => {} });

export function ReadsProvider({ children }: { children: ReactNode }) {
  const { user, ready: authReady } = useAuth();
  const [map, setMap] = useState<ReadMap>({});
  const [ready, setReady] = useState(false);
  const mapRef = useRef(map);
  mapRef.current = map;
  const synced = !!user;

  useEffect(() => {
    if (!authReady) return;
    let alive = true;
    setReady(false);
    (async () => {
      const local = (await loadDraft<ReadMap>(FILE)) ?? {};
      if (!user) { if (alive) setMap(local); return; }
      if (alive) setMap(local);
      try {
        const r = Object.keys(local).length
          ? await api<{ reads: ReadMap }>("/me/reading/import", { body: { reads: local } })
          : await api<{ reads: ReadMap }>("/me/reading");
        if (Object.keys(local).length) await saveDraft(FILE, null);
        if (alive) setMap(r.reads);
      } catch { /* hors ligne : on affiche la lecture de l'appareil */ }
    })().finally(() => alive && setReady(true));
    return () => { alive = false; };
  }, [authReady, user]);

  const mark = useCallback((version: string, osis: string, chapter: number, read: boolean) => {
    const before = mapRef.current;
    const next = withRead(before, version, osis, chapter, read);
    setMap(next);
    if (!synced) { saveDraft(FILE, next); return; }
    api("/me/reading", { body: { version, book: osis, chapter, read } }).catch(() => setMap(before));
  }, [synced]);

  return <ReadsContext.Provider value={{ map, synced, ready, mark }}>{children}</ReadsContext.Provider>;
}

export const useReads = () => useContext(ReadsContext);
