"use client";
import { useEffect, useRef } from "react";
import { personalStore, type Store } from "@/lib/personal";
import { setReadsAccount } from "@/lib/useReads";

// Moteur de synchronisation des données personnelles.
// - Connecté (compte réel) : au chargement, l'état du compte fait foi ; à la
//   première connexion sur cet appareil, les données locales y sont fusionnées.
//   Chaque modification locale est ensuite envoyée (anti-rebond 1,5 s).
// - Déconnecté : les données d'un compte précédent sont effacées de l'appareil.

const SYNC_KEYS = ["highlights", "notes", "favorites", "memoLists", "memoItems", "meditations", "plans", "history", "customPlans"] as const;

function pick(s: Store) {
  return Object.fromEntries(SYNC_KEYS.map((k) => [k, s[k]])) as Pick<Store, (typeof SYNC_KEYS)[number]>;
}

function union<T>(a: T[], b: T[], key: (x: T) => string, newer?: (x: T, y: T) => boolean): T[] {
  const map = new Map<string, T>();
  for (const x of a) map.set(key(x), x);
  for (const y of b) {
    const x = map.get(key(y));
    if (!x || (newer && newer(y, x))) map.set(key(y), y);
  }
  return [...map.values()];
}

function merge(server: Store, local: Store): Store {
  const later = (a: { updatedAt: string }, b: { updatedAt: string }) => a.updatedAt > b.updatedAt;
  return {
    ...server,
    highlights: union(server.highlights, local.highlights, (h) => h.key),
    notes: union(server.notes, local.notes, (n) => n.key, later),
    favorites: union(server.favorites, local.favorites, (f) => f.key),
    memoLists: union(server.memoLists, local.memoLists, (l) => l.id),
    memoItems: union(server.memoItems, local.memoItems, (m) => m.ref),
    meditations: union(server.meditations, local.meditations, (m) => m.id, later),
    plans: union(server.plans, local.plans, (p) => p.planSlug, (a, b) => a.completed.length > b.completed.length),
    history: union(server.history, local.history, (h) => h.href).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30),
    customPlans: union(server.customPlans, local.customPlans, (p) => p.slug),
  };
}

export function PersonalSync({ userId }: { userId: string | null }) {
  const ready = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { setReadsAccount(userId); }, [userId]);

  useEffect(() => {
    const local = personalStore.read();
    if (!userId) {
      if (local.syncedUserId) personalStore.clear();
      return;
    }
    let cancelled = false;
    const push = async () => {
      const res = await fetch("/api/personal", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pick(personalStore.read())) });
      if (!res.ok) console.warn("Synchronisation impossible", res.status);
    };
    (async () => {
      const res = await fetch("/api/personal", { cache: "no-store" });
      if (!res.ok || cancelled) return;
      const { store } = (await res.json()) as { store: Store };
      const current = personalStore.read();
      if (current.syncedUserId === userId) {
        personalStore.replace({ ...current, ...store, syncedUserId: userId });
      } else {
        // Première synchronisation de ce compte sur cet appareil : fusion.
        const base = current.syncedUserId ? { ...current, ...pick({ ...current, highlights: [], notes: [], favorites: [], memoLists: [], memoItems: [], meditations: [], plans: [], history: [], customPlans: [] }) } : current;
        personalStore.replace({ ...merge({ ...current, ...store }, base), syncedUserId: userId });
        await push();
      }
      ready.current = true;
    })().catch(() => {});

    const onChange = (e: Event) => {
      if (!ready.current || (e as CustomEvent).detail?.source === "sync") return;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => push().catch(() => {}), 1500);
    };
    window.addEventListener("sage-msa:personal", onChange);
    const flush = () => { if (timer.current) { clearTimeout(timer.current); navigator.sendBeacon?.("/api/personal/beacon", JSON.stringify(pick(personalStore.read()))); } };
    window.addEventListener("pagehide", flush);
    return () => {
      cancelled = true;
      window.removeEventListener("sage-msa:personal", onChange);
      window.removeEventListener("pagehide", flush);
    };
  }, [userId]);

  return null;
}
