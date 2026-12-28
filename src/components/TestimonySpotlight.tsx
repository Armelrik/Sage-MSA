import Image from "next/image";
import Link from "next/link";
import { BookOpen, Building2, PenLine, Quote, Sparkles } from "lucide-react";
import type { Category, Church, Testimony } from "@/lib/types";
import { formatRef, refHref } from "@/lib/bible/refs";
import { formatDate } from "@/lib/format";
import { Initials } from "./cards";

/** Grand encart du témoignage à la une : le récit d'abord, la Parole à côté. */
export function FeaturedTestimony({ t, church, category, verseText }: { t: Testimony; church?: Church; category?: Category; verseText?: string | null }) {
  const verse = t.verses[0];
  // Début du récit, sauf la mention de démonstration, pour donner envie de lire la suite.
  const excerpt = t.story.find((p) => p && !p.startsWith("Exemple de démonstration") && p !== t.summary);
  return (
    <article className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#3b1d7a] via-msa-violet to-msa-deep text-white shadow-card">
      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-msa-gold/25 blur-3xl" />
      <div className="relative grid gap-6 p-6 sm:p-8 md:grid-cols-[180px_1fr] md:items-start">
        <Link href={`/temoignages/${t.slug}`} className="relative mx-auto block h-36 w-36 overflow-hidden rounded-2xl ring-4 ring-white/20 md:h-44 md:w-44" aria-label={t.title}>
          {t.photo ? <Image src={t.photo} alt="" fill className="object-cover" sizes="176px" /> : <Initials name={t.publicName} />}
        </Link>
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-msa-gold">
            <Sparkles className="h-4 w-4" /> Témoignage à la une{category ? ` · ${category.name}` : ""}
          </p>
          <h2 className="mt-2 text-2xl font-bold leading-tight sm:text-3xl">
            <Link href={`/temoignages/${t.slug}`} className="hover:underline">{t.title}</Link>
          </h2>
          <blockquote className="mt-4 flex gap-3 text-lg leading-relaxed text-white/95">
            <Quote className="mt-1 h-6 w-6 shrink-0 -scale-x-100 text-msa-gold/70" />
            <span>{t.summary}</span>
          </blockquote>
          {excerpt && <p className="mt-3 line-clamp-3 text-white/75">{excerpt}</p>}
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/75">
            <span className="font-semibold text-white">{t.publicName}</span>
            {church && <span className="inline-flex items-center gap-1"><Building2 className="h-4 w-4" /> {church.name}</span>}
            {t.publishedAt && <span>{formatDate(t.publishedAt, { day: "numeric", month: "long", year: "numeric" })}</span>}
          </p>
          {verse && (
            <Link href={refHref(verse, verse.version)} className="mt-5 block rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 transition hover:bg-white/15">
              <span className="flex items-center gap-2 text-sm font-semibold text-msa-gold"><BookOpen className="h-4 w-4" /> {formatRef(verse)}</span>
              {verseText && <span className="scripture mt-1 line-clamp-3 block text-white/90">« {verseText} »</span>}
            </Link>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/temoignages/${t.slug}`} className="btn btn-gold px-5">Lire le témoignage</Link>
            <Link href="/temoignages/soumettre" className="btn bg-white/10 px-5 ring-1 ring-white/40 hover:bg-white/20"><PenLine className="h-4 w-4" /> Partager le mien</Link>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Invitation à témoigner, sobre : un texte et un bouton. */
export function ShareTestimonyBand({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col items-start gap-4 rounded-2xl bg-gradient-to-r from-msa-gold/20 via-msa-gold/10 to-white p-6 ring-1 ring-msa-gold/30 sm:flex-row sm:items-center ${className}`}>
      <div className="flex-1">
        <p className="text-lg font-bold text-msa-deep">Dieu a agi dans votre vie ?</p>
        <p className="text-slate-600">Votre témoignage peut fortifier la foi d&apos;un frère ou d&apos;une sœur. Le comité MSA le relit avec vous avant toute publication, et vous pouvez rester anonyme.</p>
      </div>
      <Link href="/temoignages/soumettre" className="btn btn-primary shrink-0 px-5"><PenLine className="h-4 w-4" /> Partager mon témoignage</Link>
    </div>
  );
}
