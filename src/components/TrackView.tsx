"use client";
import { useEffect } from "react";

/** Compte une consultation par onglet et par contenu (anonyme). */
export function TrackView({ entity, slug }: { entity: string; slug: string }) {
  useEffect(() => {
    const k = `sage-msa:vu:${entity}:${slug}`;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* navigation privée */ }
    const body = JSON.stringify({ entity, key: slug });
    if (!navigator.sendBeacon?.("/api/view", new Blob([body], { type: "application/json" })))
      fetch("/api/view", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
  }, [entity, slug]);
  return null;
}
