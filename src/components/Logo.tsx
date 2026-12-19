import Link from "next/link";

/** Logo Maison de Sagesse et d'Adoration (emblème vectoriel) + nom de la plateforme. */
export function Logo({ compact = false, light = true }: { compact?: boolean; light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="Sage MSA — accueil">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={light ? "/brand/msa-mark-white.svg" : "/brand/msa-mark-blue.svg"} alt="Logo MSA" className="h-11 w-auto lg:h-12" width={43} height={56} />
      {!compact && (
        <span className="leading-tight">
          <span className={`block text-2xl font-bold tracking-tight ${light ? "text-white" : "text-msa-deep"}`}>
            Sage <span className="text-msa-gold">MSA</span>
          </span>
          <span className={`hidden text-xs xl:block ${light ? "text-white/70" : "text-slate-500"}`}>Maison de Sagesse et d&apos;Adoration</span>
        </span>
      )}
    </Link>
  );
}
