"use client";
import { useCallback, useEffect, useState } from "react";
import type { CardState } from "@/lib/srs";

// Données personnelles côté appareil (privées par défaut). Pour un membre
// connecté avec base Neon, elles ont leur équivalent en base (tables user_*),
// protégé par RLS ; ce stockage local permet aussi l'usage hors connexion.

export type Highlight = { key: string; color: string };
export type Note = { key: string; ref: string; body: string; updatedAt: string };
export type FavoriteVerse = { key: string; ref: string; text: string; addedAt: string };
export type MemoItem = { id: string; listId: string; ref: string; href: string; text: string; card: CardState };
export type MemoList = { id: string; name: string };
export type Meditation = {
  id: string; title: string; date: string; mode: "soap" | "libre"; passages: string[];
  scripture: string; observation: string; application: string; prayer: string; free: string; resolutions: string;
  favorite: boolean; updatedAt: string;
};
export type PlanProgress = { planSlug: string; startedOn: string; completed: number[]; reminders: boolean };
export type HistoryEntry = { href: string; label: string; at: string };

type Store = {
  highlights: Highlight[];
  notes: Note[];
  favorites: FavoriteVerse[];
  memoLists: MemoList[];
  memoItems: MemoItem[];
  meditations: Meditation[];
  plans: PlanProgress[];
  history: HistoryEntry[];
};

const KEY = "sage-msa:personal:v1";
const EMPTY: Store = {
  highlights: [], notes: [], favorites: [], memoLists: [{ id: "default", name: "Mes versets" }],
  memoItems: [], meditations: [], plans: [], history: [],
};

function read(): Store {
  if (typeof window === "undefined") return EMPTY;
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return EMPTY;
  }
}

function write(s: Store) {
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new CustomEvent("sage-msa:personal"));
}

/** Hook d'accès au carnet personnel, synchronisé entre composants et onglets. */
export function usePersonal() {
  const [store, setStore] = useState<Store>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setStore(read());
    sync();
    setReady(true);
    window.addEventListener("sage-msa:personal", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("sage-msa:personal", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = useCallback((fn: (s: Store) => Store) => write(fn(read())), []);
  return { store, ready, update };
}

export const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));
