"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { groupActive, isActive, NAV } from "@/lib/nav";

const base = "relative flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-2 text-[15px] font-medium transition";

/** Barre de navigation : liens directs et menus déroulants (souris, clavier, toucher). */
export function NavLinks() {
  const path = usePathname();
  const [open, setOpen] = useState<number | null>(null);
  const ref = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => setOpen(null), [path]);
  useEffect(() => {
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, []);

  return (
    <nav ref={ref} className="hidden items-center gap-0.5 lg:flex" aria-label="Navigation principale">
      {NAV.map((g, i) => {
        const active = groupActive(path, g);
        const cls = `${base} ${active ? "text-msa-gold" : "text-white/90 hover:bg-white/10 hover:text-white"}`;
        if (g.href) return <Link key={g.label} href={g.href} className={cls} aria-current={active ? "page" : undefined}>{g.label}</Link>;
        const shown = open === i;
        return (
          <div key={g.label} className="relative"
            onMouseEnter={() => { clearTimeout(timer.current); setOpen(i); }}
            onMouseLeave={() => { timer.current = setTimeout(() => setOpen((o) => (o === i ? null : o)), 150); }}>
            <button type="button" className={cls} aria-expanded={shown} aria-haspopup="true" onClick={() => setOpen(shown ? null : i)}>
              {g.label} <ChevronDown className={`h-4 w-4 transition ${shown ? "rotate-180" : ""}`} />
            </button>
            {shown && (
              <div className="absolute left-1/2 top-full z-50 w-72 -translate-x-1/2 pt-2">
                <ul className="rounded-2xl bg-white p-2 text-slate-800 shadow-2xl ring-1 ring-black/5">
                  {g.items!.map((it) => (
                    <li key={it.href}>
                      <Link href={it.href} className={`block rounded-xl px-3 py-2.5 hover:bg-msa-mist ${isActive(path, it.href) ? "bg-msa-mist" : ""}`}
                        aria-current={isActive(path, it.href) ? "page" : undefined}>
                        <span className="block font-semibold text-msa-deep">{it.label}</span>
                        {it.desc && <span className="block text-xs text-slate-500">{it.desc}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
