import Link from "next/link";

/** Emblème provisoire. Remplacer /brand/icon.svg par le logo officiel MSA. */
export function Logo({ compact = false, light = true }: { compact?: boolean; light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="Sage MSA — accueil">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/icon.svg" alt="" className="h-10 w-10 rounded-xl" />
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
