"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Home, Radio, Sparkles, UserRound } from "lucide-react";
import { isActive } from "@/lib/nav";

const TABS = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/temoignages", label: "Témoignages", icon: Sparkles },
  { href: "/bible", label: "Bible", icon: BookOpen },
  { href: "/radio", label: "Radio", icon: Radio },
  { href: "/mon-espace", label: "Mon espace", icon: UserRound },
];

export function MobileTabBar() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Navigation mobile">
      <ul className="grid grid-cols-5">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = isActive(path, href) || (href === "/bible" && (path.startsWith("/comprendre") || path.startsWith("/meditation")));
          return (
            <li key={href}>
              <Link href={href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${active ? "font-semibold text-msa-sky" : "text-slate-500"}`}>
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
