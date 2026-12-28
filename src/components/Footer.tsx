import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-16 bg-msa-deep pb-24 pt-12 text-white/80 lg:pb-12">
      <div className="container-page grid gap-8 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-md text-sm">La Parole • L&apos;édification • Les témoignages • Les actualités. Plateforme numérique du réseau Maison de Sagesse et d&apos;Adoration.</p>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold text-white">Découvrir</p>
          <ul className="space-y-1">
            <li><Link href="/programmes">Programmes</Link></li>
            <li><Link href="/eglises">Nos églises</Link></li>
            <li><Link href="/intervenants/jacques-amessan">Pasteur Jacques Amessan</Link></li>
            <li><Link href="/temoignages/soumettre">Partager un témoignage</Link></li>
            <li><Link href="/comprendre">Comprendre la Bible</Link></li>
            <li><Link href="/priere">Sujets de prière</Link></li>
            <li><Link href="/radio">Radio MSA</Link></li>
            <li><Link href="/ecouter">Écouter les prédications</Link></li>
            <li><Link href="/dons">Faire un don</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold text-white">Informations</p>
          <ul className="space-y-1">
            <li><Link href="/confidentialite">Confidentialité et consentements</Link></li>
            <li><Link href="/admin">Administration</Link></li>
            <li>Angré 7e tranche, salle Orxane Event — Abidjan</li>
          </ul>
        </div>
      </div>
      <p className="container-page mt-10 text-xs text-white/50">© 2026 Maison de Sagesse et d&apos;Adoration.</p>
    </footer>
  );
}
