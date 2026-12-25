"use client";
import { useEffect, useSyncExternalStore } from "react";
import { setReadAction, loadReadsAction } from "@/app/bible/actions";
import { cleanReads, withRead, type ReadMap } from "@/lib/bible/reading";

// Chapitres lus : sur l'appareil pour un visiteur, dans le compte pour un membre
// (la lecture faite avant la connexion y est ajoutée). Un seul chargement par page.

const KEY = "sage-msa:reads:v1";
const LAST = "sage-msa:reads:version";
type State = { map: ReadMap; ready: boolean; synced: boolean };
let state: State = { map: {}, ready: false, synced: false };
let loading: Promise<void> | null = null;
const subs = new Set<() => void>();
const emit = (s: Partial<State>) => { state = { ...state, ...s }; subs.forEach((f) => f()); };

const local = (): ReadMap => { try { return cleanReads(JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch { return {}; } };

function load() {
  loading ??= (async () => {
    const mine = local();
    emit({ map: mine });
    try {
      const server = await loadReadsAction(Object.keys(mine).length ? mine : null);
      if (server) { localStorage.removeItem(KEY); emit({ map: server, synced: true }); }
    } catch { /* hors ligne : on garde l'appareil */ }
    emit({ ready: true });
  })();
  return loading;
}

/** Appelé quand le compte connecté change (connexion, déconnexion) : recharge la lecture. */
let account: string | null | undefined;
export function setReadsAccount(id: string | null) {
  if (account === undefined) { account = id; return; }
  if (account === id) return;
  account = id;
  loading = null;
  emit({ map: {}, ready: false, synced: false });
  if (subs.size) load();
}

export function lastReadVersion(): string | null {
  return typeof localStorage === "undefined" ? null : localStorage.getItem(LAST);
}

export async function markChapter(version: string, osis: string, chapter: number, read: boolean) {
  const before = state.map;
  emit({ map: withRead(state.map, version, osis, chapter, read) });
  if (read) localStorage.setItem(LAST, version);
  if (!state.synced) { localStorage.setItem(KEY, JSON.stringify(state.map)); return; }
  try {
    const r = await setReadAction(version, osis, chapter, read);
    if (!r.ok) throw new Error();
  } catch {
    emit({ map: before });
  }
}

export function useReads() {
  useEffect(() => { load(); }, []);
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state, () => state);
}
