import Link from "next/link";
import { BookOpen, ChevronRight, HeartHandshake, Newspaper, PenSquare, PlayCircle, BookMarked, Library } from "lucide-react";
import { BDM_URL } from "@/lib/format";

const TILES = [
  { href: "/temoignages", title: "Témoignages", sub: "Les œuvres de Dieu", icon: HeartHandshake, cls: "from-[#5B2FA8] to-msa-violet" },
  { href: "/extraits", title: "Extraits", sub: "Prédications et services", icon: PlayCircle, cls: "from-[#1565D8] to-msa-sky" },
  { href: "/bible", title: "Bible", sub: "Lire et explorer les Écritures", icon: BookOpen, cls: "from-[#0B4F6C] to-[#14708F]" },
  { href: "/meditation", title: "Méditation", sub: "Étude, notes et mémorisation", icon: PenSquare, cls: "from-[#6A2FA8] to-[#8D4FD1]" },
  { href: "/news", title: "News MSA", sub: "Actualités du ministère", icon: Newspaper, cls: "from-msa-blue to-msa-sky" },
  { href: "/bdm", title: "BTB Mag", sub: "Collectif des Frères en Christ", icon: BookMarked, cls: "from-[#A86B12] to-msa-gold" },
  { href: "/bibliotheque", title: "Sophos", sub: "Les livres du Pst Amessan", icon: Library, cls: "col-span-2 sm:col-span-1 from-[#2a1f5c] to-msa-deep" },
];

export function UniverseTiles() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 lg:gap-4">
      {TILES.map(({ href, title, sub, icon: Icon, cls }) => (
        <Link key={href} href={href} className={`group relative flex min-h-[110px] flex-col items-center justify-center rounded-2xl bg-gradient-to-br ${cls} p-4 text-center text-white shadow-card transition hover:-translate-y-1 lg:min-h-[124px]`}>
          <Icon className="mb-2 h-9 w-9" strokeWidth={1.6} />
          <span className="text-lg font-bold leading-tight">{title}</span>
          <span className="text-xs text-white/85">{sub}</span>
          <ChevronRight className="absolute bottom-3 right-3 hidden h-4 w-4 opacity-80 lg:block" />
        </Link>
      ))}
    </div>
  );
}
export { BDM_URL };
