"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Marque les notifications comme lues après affichage (le surlignage reste visible). */
export function MarkNotificationsRead({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!enabled) return;
    fetch("/api/notifications/read", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids: "all" }) })
      .then((r) => { if (r.ok) setTimeout(() => router.refresh(), 4000); })
      .catch(() => {});
  }, [enabled, router]);
  return null;
}
