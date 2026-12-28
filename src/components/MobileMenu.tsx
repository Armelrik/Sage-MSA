"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { isActive, NAV } from "@/lib/nav";

/** Menu des petits écrans : mêmes rubriques que la barre du haut. */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  const link = (href: string, label: string) => (
    <Link key={href} href={href} aria-current={isActive(path, href) ? "page" : undefined}
      className={`block rounded-lg px-3 py-2.5 ${isActive(path, href) ? "bg-white/10 font-semibold text-msa-gold" : "text-white/90 hover:bg-white/10"}`}>{label}</Link>
  );
  return (
    <div className="lg:hidden">
      <button aria-label={open ? "Fermer le menu" : "Menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="-ml-2 rounded-full p-2 hover:bg-white/10">
        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
      {open && (
        <nav className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/10 bg-msa-deep pb-24 shadow-xl" aria-label="Menu">
          <div className="container-page space-y-4 pt-4">
            <div className="grid grid-cols-3 gap-1">{NAV.filter((g) => g.href).map((g) => link(g.href!, g.label))}</div>
            {NAV.filter((g) => g.items).map((g) => (
              <div key={g.label}>
                <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-msa-gold/80">{g.label}</p>
                <div className="grid grid-cols-2 gap-1">{g.items!.map((i) => link(i.href, i.label))}</div>
              </div>
            ))}
            <div>
              <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-msa-gold/80">Mon compte</p>
              <div className="grid grid-cols-2 gap-1">{link("/mon-espace", "Mon espace")}{link("/notifications", "Notifications")}</div>
            </div>
            <Link href="/dons" className="block rounded-full bg-msa-gold px-4 py-3 text-center font-semibold text-msa-deep">Faire un don</Link>
          </div>
        </nav>
      )}
    </div>
  );
}
