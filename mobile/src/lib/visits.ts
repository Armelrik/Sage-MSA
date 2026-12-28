import { useEffect } from "react";
import { usePathname } from "expo-router";
import { API_URL } from "@/lib/api";
import { getItem, setItem } from "@/lib/storage";

// Fréquentation anonyme de l'application : même principe que sur le site
// (identifiant tiré au hasard, renouvelé chaque jour, jamais lié au compte).
const KEY = "sage-msa.visiteur";
const rand16 = () => Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join("");

async function visitorOfDay() {
  const today = new Date().toISOString().slice(0, 10);
  const [day, id] = ((await getItem(KEY).catch(() => null)) ?? "").split(":");
  if (day === today && /^[0-9a-f]{16}$/.test(id ?? "")) return id!;
  const fresh = rand16();
  await setItem(KEY, `${today}:${fresh}`).catch(() => {});
  return fresh;
}

export function useVisitTracking() {
  const path = usePathname();
  useEffect(() => {
    if (!path) return;
    const p = `/app${path === "/" ? "" : path}`.slice(0, 200);
    visitorOfDay()
      .then((v) => fetch(`${API_URL}/api/visit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ v, p, app: true }) }))
      .catch(() => {});
  }, [path]);
}
