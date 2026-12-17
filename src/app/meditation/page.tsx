import { meditationOfDay, todayIso } from "@/lib/daily";
import Link from "next/link";
import { ArrowRight, BookOpen, Brain, NotebookPen, Star } from "lucide-react";
import { getPassageText } from "@/lib/data";
import { formatRef } from "@/lib/bible/refs";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Méditation" };

const TILES = [
  { href: "/meditation/journal", title: "Mes méditations", sub: "Mon journal spirituel", icon: NotebookPen, cls: "from-msa-blue to-msa-sky" },
  { href: "/meditation/memorisation", title: "Mémorisation", sub: "Apprendre des versets", icon: Brain, cls: "from-[#6A2FA8] to-[#8D4FD1]" },
  { href: "/meditation/plans", title: "Plans de lecture", sub: "Parcours bibliques", icon: BookOpen, cls: "from-[#0B4F6C] to-[#1C7FA6]" },
  { href: "/meditation/favoris", title: "Mes favoris", sub: "Versets et passages", icon: Star, cls: "from-[#A86B12] to-msa-gold" },
];

export default async function MeditationPage() {
  const m = { ...meditationOfDay(), date: todayIso() };
  const text = await getPassageText("lsg", m);
  return (
    <div className="container-page py-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-msa-deep via-msa-blue to-[#3a2a7a] p-8 text-white shadow-card sm:p-10">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-msa-gold/25 blur-3xl" />
        <p className="text-sm uppercase tracking-widest text-white/70">Ma méditation du jour · {formatDate(m.date, { day: "numeric", month: "long", year: "numeric" })}</p>
        <blockquote className="scripture mt-4 max-w-3xl text-2xl">« {text} »</blockquote>
        <p className="mt-3 font-semibold text-msa-gold">{formatRef(m)}</p>
        <Link href={`/meditation/journal?ref=${encodeURIComponent(formatRef(m))}&text=${encodeURIComponent(text ?? "")}`} className="btn mt-6 bg-white/15 ring-1 ring-white/40 hover:bg-white/25">
          Commencer ma méditation <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {TILES.map(({ href, title, sub, icon: Icon, cls }) => (
          <Link key={href} href={href} className={`rounded-2xl bg-gradient-to-br ${cls} p-6 text-white shadow-card transition hover:-translate-y-1`}>
            <Icon className="h-9 w-9" strokeWidth={1.6} />
            <p className="mt-3 text-lg font-bold">{title}</p>
            <p className="text-sm text-white/85">{sub}</p>
          </Link>
        ))}
      </div>
      <p className="mt-8 text-sm text-slate-500">Vos méditations, notes et listes sont privées : elles ne sont jamais visibles par les autres utilisateurs.</p>
    </div>
  );
}
