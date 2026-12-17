"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { parseRef, refHref } from "@/lib/bible/refs";

/** Accepte une référence (« Marc 5:34 ») ou un mot / une expression. */
export function BibleSearchBox({ initial = "", dark = true }: { initial?: string; dark?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const ref = parseRef(value);
        router.push(ref ? refHref(ref) : `/bible/recherche?q=${encodeURIComponent(value)}`);
      }}
      className={`flex items-center gap-2 rounded-full px-4 py-2 ${dark ? "bg-white/10 ring-1 ring-white/30" : "bg-white ring-1 ring-slate-200"}`}
    >
      <Search className="h-5 w-5 opacity-70" />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Jean 11:40, « la foi », grâce…"
        aria-label="Rechercher une référence ou un mot"
        className={`w-full bg-transparent text-sm outline-none ${dark ? "placeholder:text-white/60" : ""}`}
      />
    </form>
  );
}
