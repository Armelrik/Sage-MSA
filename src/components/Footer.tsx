import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Logo } from "./Logo";
import { BTB_URL, NAV } from "@/lib/nav";

export function Footer() {
  const groups = NAV.filter((g) => g.items);
  return (
    <footer className="mt-16 bg-msa-deep pb-24 pt-12 text-white/80 lg:pb-12">
      <div className="container-page grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <Logo tagline />
          <p className="mt-4 max-w-sm text-sm">La Parole • L&apos;édification • Les témoignages • Les actualités. Plateforme numérique du réseau Maison de Sagesse et d&apos;Adoration.</p>
          <Link href="/dons" className="mt-5 inline-block rounded-full bg-msa-gold px-4 py-2 text-sm font-semibold text-msa-deep hover:brightness-105">Faire un don</Link>
        </div>
        {groups.map((g) => (
          <div key={g.label} className="text-sm">
            <p className="mb-2 font-semibold text-white">{g.label}</p>
            <ul className="space-y-1.5">{g.items!.map((i) => <li key={i.href}><Link href={i.href} className="hover:text-white">{i.label}</Link></li>)}</ul>
          </div>
        ))}
        <div className="text-sm">
          <p className="mb-2 font-semibold text-white">Communauté</p>
          <ul className="space-y-1.5">
            <li><Link href="/temoignages" className="hover:text-white">Témoignages</Link></li>
            <li><Link href="/temoignages/soumettre" className="hover:text-white">Partager un témoignage</Link></li>
            <li><Link href="/priere" className="hover:text-white">Sujets de prière</Link></li>
            <li><Link href="/intervenants/jacques-amessan" className="hover:text-white">Pasteur Jacques Amessan</Link></li>
            <li>
              <a href={BTB_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-white">
                Collectif des Frères en Christ <ExternalLink className="h-3 w-3" />
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="container-page mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 Maison de Sagesse et d&apos;Adoration · Angré 7e tranche, salle Orxane Event — Abidjan</p>
        <p className="flex gap-4"><Link href="/confidentialite" className="hover:text-white">Confidentialité et consentements</Link><Link href="/admin" className="hover:text-white">Administration</Link></p>
      </div>
    </footer>
  );
}
