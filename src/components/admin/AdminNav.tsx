"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Administration" className="border-b border-slate-200 bg-white">
      <div className="container-page flex gap-1 overflow-x-auto py-2 text-sm">
        {links.map((l) => {
          const active = l.href === "/admin" ? path === "/admin" : path === l.href || path.startsWith(`${l.href}/`);
          return (
            <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-full px-3 py-1.5 ${active ? "bg-msa-blue text-white" : "text-slate-600 hover:bg-msa-mist"}`}>
              {l.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
