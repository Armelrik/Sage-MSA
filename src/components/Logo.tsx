import Link from "next/link";

/** Logo Maison de Sagesse et d'Adoration (emblème vectoriel) + nom de la plateforme, toujours sur une ligne. */
export function Logo({ compact = false, light = true, tagline = false }: { compact?: boolean; light?: boolean; tagline?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Sage MSA — accueil">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={light ? "/brand/msa-mark-white.svg" : "/brand/msa-mark-blue.svg"} alt="" className="h-10 w-auto" width={31} height={40} />
      {!compact && (
        <span className="flex flex-col whitespace-nowrap leading-none">
          <span className={`text-xl font-bold tracking-tight ${light ? "text-white" : "text-msa-deep"}`}>
            Sage <span className="text-msa-gold">MSA</span>
          </span>
          {tagline && <span className={`mt-1 text-xs ${light ? "text-white/70" : "text-slate-500"}`}>Maison de Sagesse et d&apos;Adoration</span>}
        </span>
      )}
    </Link>
  );
}
