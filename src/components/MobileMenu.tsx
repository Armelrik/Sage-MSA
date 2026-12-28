"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const LINKS = [
  ["/", "Accueil"], ["/temoignages", "Témoignages"], ["/extraits", "Extraits"], ["/bible", "Bible"], ["/comprendre", "Comprendre la Bible"], ["/meditation", "Méditation"], ["/priere", "Prière"], ["/radio", "Radio MSA"], ["/ecouter", "Écouter (audio)"],
  ["/news", "News MSA"], ["/bdm", "BDM Magazine"], ["/bibliotheque", "Bibliothèque Sophos"], ["/programmes", "Programmes"], ["/eglises", "Nos églises"], ["/dons", "Faire un don"], ["/notifications", "Notifications"], ["/mon-espace", "Mon espace"],
];

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="lg:hidden">
      <button aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-full p-2 hover:bg-white/10">
        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
      {open && (
        <nav className="absolute inset-x-0 top-full border-t border-white/10 bg-msa-deep pb-4 shadow-xl">
          <ul className="container-page grid grid-cols-2 gap-1 pt-3">
            {LINKS.map(([href, label]) => <li key={href}><Link href={href} className="block rounded-lg px-3 py-2.5 text-white/90 hover:bg-white/10">{label}</Link></li>)}
          </ul>
        </nav>
      )}
    </div>
  );
}
