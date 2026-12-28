import Image from "next/image";
import Link from "next/link";
import { BookOpen, Building2, CalendarDays, ChevronRight, Play } from "lucide-react";
import type { Church, NewsArticle, Testimony, VideoClip, Category, MsaEvent } from "@/lib/types";
import { formatRef, refHref } from "@/lib/bible/refs";
import { formatDate } from "@/lib/format";
import { clipDuration, formatTimecode } from "@/lib/video";

const CATEGORY_TONES = ["bg-violet-100 text-violet-800", "bg-blue-100 text-blue-800", "bg-pink-100 text-pink-800", "bg-amber-100 text-amber-800", "bg-emerald-100 text-emerald-800"];

export function CategoryPill({ category, index = 0 }: { category?: Category; index?: number }) {
  if (!category) return null;
  return <span className={`chip px-2.5 py-0.5 text-xs ${CATEGORY_TONES[index % CATEGORY_TONES.length]}`}>{category.name}</span>;
}

export function VerseLink({ verse: r, version }: { verse: { book: string; chapter: number; verseStart: number; verseEnd?: number }; version?: string }) {
  return (
    <Link href={refHref(r, version)} className="inline-flex items-center gap-1.5 rounded-lg bg-msa-mist px-2.5 py-1 text-sm font-semibold text-msa-blue ring-1 ring-msa-blue/10 hover:bg-blue-50">
      <BookOpen className="h-4 w-4" /> {formatRef(r)}
    </Link>
  );
}

export function Initials({ name }: { name: string }) {
  const initials = name.replace(/^(Sœur|Frère|Famille)\s+/i, "").split(/[\s.]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("") || "✦";
  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-msa-violet via-msa-blue to-msa-deep text-2xl font-bold text-white/90">
      {initials}
    </div>
  );
}

export function TestimonyCard({ t, church, category, layout = "row" }: { t: Testimony; church?: Church; category?: Category; layout?: "row" | "compact" }) {
  return (
    <article className="card group flex gap-4 p-3 transition hover:-translate-y-0.5">
      <Link href={`/temoignages/${t.slug}`} className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl sm:h-32 sm:w-32" aria-label={t.title}>
        {t.photo ? <Image src={t.photo} alt="" fill className="object-cover" sizes="128px" /> : <Initials name={t.publicName} />}
        {t.videoDuration && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-xs text-white">
            <Play className="h-3 w-3 fill-white" /> {t.videoDuration}
          </span>
        )}
      </Link>
      <div className="min-w-0 flex-1 py-1">
        {layout === "row" && <CategoryPill category={category} />}
        <h3 className="mt-1 line-clamp-2 font-bold leading-snug text-msa-deep">
          <Link href={`/temoignages/${t.slug}`} className="hover:underline">{t.title}</Link>
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          {church && <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{church.name}</span>}
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{formatDate(t.publishedAt ?? t.eventDate)}</span>
        </p>
        {t.verses[0] && <div className="mt-2"><VerseLink verse={t.verses[0]} version={t.verses[0].version} /></div>}
      </div>
    </article>
  );
}

export function ClipCard({ c, speakerName, large = false }: { c: VideoClip; speakerName?: string; large?: boolean }) {
  const extractDuration = clipDuration(c.startSeconds, c.endSeconds);
  // Le badge recouvre la durée incrustée dans la miniature : jamais vide.
  const badge = c.isFullVideo ? c.fullDuration : extractDuration ?? formatTimecode(c.startSeconds);
  return (
    <article className="card overflow-hidden">
      <Link href={`/extraits/${c.slug}`} className="group relative block aspect-video overflow-hidden bg-msa-deep">
        <Image src={c.cover} alt="" fill className="object-cover transition duration-500 group-hover:scale-105" sizes={large ? "(min-width:1024px) 40vw, 100vw" : "(min-width:1024px) 25vw, 50vw"} />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/50 ring-2 ring-white/80 transition group-hover:scale-110">
            <Play className="h-6 w-6 fill-white text-white" />
          </span>
        </span>
        {badge && (
          <span className="absolute bottom-[3%] right-[2%] flex h-[22%] min-w-[40%] items-center justify-center rounded-full bg-[#2b2b2b] px-2 text-[clamp(.7rem,2.2vw,1.25rem)] font-bold text-white">
            {badge}
          </span>
        )}
        {!c.isFullVideo && <span className="absolute left-2 top-2 rounded-md bg-msa-gold px-2 py-0.5 text-xs font-bold text-msa-deep">Extrait · {formatTimecode(c.startSeconds)}</span>}
      </Link>
      <div className="p-3">
        <h3 className="line-clamp-2 font-semibold leading-snug text-msa-deep"><Link href={`/extraits/${c.slug}`}>{c.title}</Link></h3>
        <p className="mt-1 text-xs text-slate-500">{speakerName ? `${speakerName} · ` : ""}{formatDate(c.date)}</p>
      </div>
    </article>
  );
}

export function NewsCard({ n, label, featured = false }: { n: NewsArticle; label: string; featured?: boolean }) {
  if (featured)
    return (
      <Link href={`/news/${n.slug}`} className="group relative block aspect-[16/9] overflow-hidden rounded-2xl shadow-card">
        <Image src={n.image} alt="" fill className="object-cover transition duration-500 group-hover:scale-105" sizes="(min-width:1024px) 40vw, 100vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-msa-deep via-msa-deep/40 to-transparent" />
        <div className="absolute bottom-0 p-5 text-white">
          <span className="chip bg-white text-xs text-msa-deep">{label}</span>
          <h3 className="mt-2 text-xl font-bold leading-tight">{n.title}</h3>
          <p className="mt-1 text-sm text-white/80">{formatDate(n.publishedAt)} · {label}</p>
        </div>
      </Link>
    );
  return (
    <Link href={`/news/${n.slug}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-msa-mist">
      <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg">
        <Image src={n.image} alt="" fill className="object-cover" sizes="96px" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-semibold text-msa-deep">{n.title}</p>
        <p className="mt-0.5 text-xs text-slate-500">{formatDate(n.publishedAt)} · {label}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-slate-400" />
    </Link>
  );
}

export function EventRow({ e }: { e: MsaEvent }) {
  const d = new Date(e.startsAt);
  return (
    <Link href={`/programmes/${e.slug}`} className="flex items-center gap-4 rounded-xl p-2 hover:bg-msa-mist">
      <div className="w-16 shrink-0 rounded-xl bg-gradient-to-b from-msa-violet to-msa-blue py-2 text-center text-white">
        <p className="text-[11px] uppercase">{formatDate(e.startsAt, { weekday: "short" }).replace(".", "")}</p>
        <p className="text-2xl font-bold leading-none">{formatDate(e.startsAt, { day: "2-digit" })}</p>
        <p className="text-[11px] uppercase">{formatDate(e.startsAt, { month: "short" }).replace(".", "")}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-msa-deep">{e.name}</p>
        <p className="text-sm text-slate-500">{e.venue} · {d.getUTCFullYear()}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-slate-400" />
    </Link>
  );
}

export function SectionHeader({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="section-title">{title}</h2>
      {href && <Link href={href} className="text-sm font-medium text-msa-sky hover:underline">{linkLabel ?? "Voir tout"} →</Link>}
    </div>
  );
}

export function PageHero({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <section className="bg-gradient-to-br from-msa-deep via-msa-blue to-msa-violet text-white">
      <div className="container-page py-10 sm:py-14">
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-white/80">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}
