"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Radio } from "lucide-react";

type LiveLite = { id: string; title: string } | null;

/** Bandeau rouge « En direct » sous l'en-tête, rafraîchi toutes les minutes. */
export function LiveBanner() {
  const path = usePathname();
  const [live, setLive] = useState<LiveLite>(null);
  useEffect(() => {
    let stop = false;
    const load = () => fetch("/api/v1/live").then((r) => (r.ok ? r.json() : null)).then((d) => { if (!stop) setLive(d?.live ?? null); }).catch(() => {});
    load();
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 60_000);
    return () => { stop = true; clearInterval(t); };
  }, []);
  if (!live || path.startsWith("/direct") || path.startsWith("/admin")) return null;
  return (
    <Link href="/direct" className="block bg-red-600 text-white hover:bg-red-700">
      <span className="container-page flex items-center gap-3 py-2 text-sm">
        <span className="relative flex h-2.5 w-2.5 shrink-0"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" /></span>
        <Radio className="h-4 w-4 shrink-0" />
        <span className="font-bold uppercase tracking-wide">En direct</span>
        <span className="min-w-0 flex-1 truncate">{live.title}</span>
        <span className="shrink-0 rounded-full bg-white px-3 py-0.5 font-semibold text-red-700">Regarder</span>
      </span>
    </Link>
  );
}
