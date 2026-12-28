"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/temoignages", label: "Témoignages" },
  { href: "/extraits", label: "Extraits" },
  { href: "/bible", label: "Bible" },
  { href: "/meditation", label: "Méditation" },
  { href: "/priere", label: "Prière" },
  { href: "/radio", label: "Radio" },
  { href: "/news", label: "News" },
  { href: "/bdm", label: "BDM" },
  { href: "/bibliotheque", label: "Sophos" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Navigation principale">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`relative whitespace-nowrap px-2.5 py-2 text-[15px] transition ${active ? "text-msa-gold" : "text-white/90 hover:text-white"}`}
            aria-current={active ? "page" : undefined}
          >
            {l.label}
            {active && <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded bg-msa-gold" />}
          </Link>
        );
      })}
    </nav>
  );
}
