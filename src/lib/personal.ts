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
export type CustomPlan = { id: string; slug: string; title: string; description: string; days: { day: number; readings: string[] }[] };

export type Store = {
  highlights: Highlight[];
  notes: Note[];
  favorites: FavoriteVerse[];
  memoLists: MemoList[];
  memoItems: MemoItem[];
  meditations: Meditation[];
  plans: PlanProgress[];
  history: HistoryEntry[];
  customPlans: CustomPlan[];
  /** Compte avec lequel ces données ont été synchronisées (null : appareil seul). */
  syncedUserId?: string | null;
  /** Dernière modification locale (ms), pour la synchronisation. */
  updatedAt?: number;
};

const KEY = "sage-msa:personal:v1";
const EMPTY: Store = {
  highlights: [], notes: [], favorites: [], memoLists: [{ id: "default", name: "Mes versets" }],
  memoItems: [], meditations: [], plans: [], history: [], customPlans: [],
};

export const EMPTY_STORE = EMPTY;

function read(): Store {
  if (typeof window === "undefined") return EMPTY;
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return EMPTY;
  }
}

function write(s: Store, source: "user" | "sync" = "user") {
  const next = source === "user" ? { ...s, updatedAt: Date.now() } : s;
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("sage-msa:personal", { detail: { source } }));
}

/** Accès hors React, pour le moteur de synchronisation. */
export const personalStore = {
  read,
  replace: (s: Store) => write(s, "sync"),
  clear: () => write({ ...EMPTY, syncedUserId: null }, "sync"),
};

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

/** Jours consécutifs d'activité (méditation, lecture, révision) jusqu'à aujourd'hui ou hier. */
export function activityStreak(s: Store, today = new Date()): number {
  const days = new Set<string>();
  for (const m of s.meditations) days.add(m.date.slice(0, 10));
  for (const h of s.history) days.add(h.at.slice(0, 10));
  for (const n of s.notes) days.add(n.updatedAt.slice(0, 10));
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const d = new Date(today);
  if (!days.has(iso(d))) d.setUTCDate(d.getUTCDate() - 1);
  let streak = 0;
  while (days.has(iso(d))) { streak++; d.setUTCDate(d.getUTCDate() - 1); }
  return streak;
}
