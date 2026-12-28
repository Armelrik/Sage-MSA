"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Identifiant du jour : tiré au hasard, gardé jusqu'à minuit, jamais lié au compte. */
function visitorOfDay() {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const [day, id] = (localStorage.getItem("sage-msa:visiteur") ?? "").split(":");
    if (day === today && /^[0-9a-f]{16}$/.test(id)) return id;
    const fresh = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem("sage-msa:visiteur", `${today}:${fresh}`);
    return fresh;
  } catch {
    return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  }
}

/** Compte les pages vues de façon anonyme (statistiques de fréquentation de l'administration). */
export function VisitTracker() {
  const path = usePathname();
  useEffect(() => {
    if (!path || path.startsWith("/admin") || navigator.webdriver) return;
    const body = JSON.stringify({ v: visitorOfDay(), p: path, r: document.referrer || "" });
    if (!navigator.sendBeacon?.("/api/visit", new Blob([body], { type: "application/json" })))
      fetch("/api/visit", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
  }, [path]);
  return null;
}
