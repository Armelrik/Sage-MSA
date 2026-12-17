"use client";
import { useState } from "react";
import { Share2 } from "lucide-react";

export function ShareButton({ title, text, entity, entityKey }: { title: string; text?: string; entity: string; entityKey: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn btn-primary w-full"
      onClick={async () => {
        const url = location.href;
        if (navigator.share) await navigator.share({ title, text, url }).catch(() => {});
        else { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2000); }
        fetch("/api/share", { method: "POST", body: JSON.stringify({ entity, key: entityKey }) }).catch(() => {});
      }}
    >
      <Share2 className="h-4 w-4" /> {done ? "Lien copié" : "Partager"}
    </button>
  );
}
