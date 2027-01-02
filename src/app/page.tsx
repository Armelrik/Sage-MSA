import { verseOfDay } from "@/lib/daily";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, CalendarDays, Clock, HandHeart, Headphones, Heart, MapPin, MessageSquareQuote, Play } from "lucide-react";
import { listQuestions } from "@/lib/lessons";
import { UniverseTiles } from "@/components/UniverseTiles";
import { ClipCard, EventRow, NewsCard, SectionHeader, TestimonyCard } from "@/components/cards";
import { HomeReadingPlan } from "@/components/HomeReadingPlan";
import {
  getCategories, getChurches, getClips, getReadingPlans, getFeaturedEvent, getNews, getPassageText, getSpeakers,
  featuredTestimony, getTestimonies, getUpcomingEvents, newsCategoryLabel,
} from "@/lib/data";
import { FeaturedTestimony } from "@/components/TestimonySpotlight";
import { formatRef, refHref } from "@/lib/bible/refs";
import { formatDate, formatTime } from "@/lib/format";

export const revalidate = 300;

export default async function HomePage() {
  const [featured, testimonies, clips, news, upcoming, churches, categories, speakers] = await Promise.all([
    getFeaturedEvent(), getTestimonies(), getClips(), getNews(), getUpcomingEvents(), getChurches(), getCategories(), getSpeakers(),
  ]);
  const lesson = (await listQuestions(null, 5).catch(() => [])).find((q) => q.open);
  const verse = verseOfDay();
  const star = featuredTestimony(testimonies);
  const others = testimonies.filter((t) => t.id !== star?.id).slice(0, 3);
  const [verseText, starVerseText] = await Promise.all([
    getPassageText("lsg", verse),
    star?.verses[0] ? getPassageText(star.verses[0].version, star.verses[0]).catch(() => null) : null,
  ]);
  const featuredClip = clips.find((c) => c.eventId === featured.id) ?? clips[0];
  const [topNews, ...otherNews] = news;
  const speaker = speakers.find((s) => featured.speakerIds.includes(s.id));

  return (
    <>
      {/* Bannière principale */}
      <section className="relative overflow-hidden bg-msa-deep text-white">
        <div className="relative mx-auto aspect-[1100/285] max-h-[420px] w-full max-w-[1600px] min-h-[220px]">
          <div className="absolute inset-y-0 left-0 w-full lg:w-[74%]">
            {featured.poster && <Image src={featured.poster} alt={featured.name} fill priority className="object-cover object-left" sizes="(min-width:1024px) 74vw, 100vw" />}
            <div className="absolute inset-y-0 right-0 hidden w-40 bg-gradient-to-r from-transparent to-msa-deep lg:block" />
          </div>
          <div className="absolute inset-y-0 right-0 hidden w-[26%] flex-col justify-center gap-4 pl-4 pr-8 lg:flex">
            <p className="flex items-center gap-3 text-base xl:text-lg"><CalendarDays className="h-7 w-7" /> {formatDate(featured.startsAt, { weekday: "long", day: "numeric", month: "short", year: "numeric" })}</p>
            <p className="flex items-center gap-3 text-base xl:text-lg"><Clock className="h-7 w-7" /> {formatTime(featured.startsAt)} – {featured.endsAt ? formatTime(featured.endsAt) : ""} GMT</p>
            <p className="flex items-center gap-3 text-base xl:text-lg"><MapPin className="h-7 w-7" /> {featured.venue}</p>
            <Link href={featuredClip ? `/extraits/${featuredClip.slug}` : `/programmes/${featured.slug}`} className="btn btn-gold w-fit px-6 py-3 text-base">
              <Play className="h-5 w-5 fill-msa-deep" /> Voir l&apos;extrait →
            </Link>
          </div>
        </div>
        <div className="container-page flex flex-wrap items-center gap-3 py-3 lg:hidden">
          <p className="text-sm text-white/80">{formatDate(featured.startsAt, { weekday: "long", day: "numeric", month: "long" })} · {featured.venue}</p>
          <Link href={`/programmes/${featured.slug}`} className="btn btn-gold ml-auto px-4 py-1.5">Voir</Link>
        </div>
      </section>

      <div className="container-page -mt-2 py-6 lg:py-8">
        <UniverseTiles />
      </div>

      {/* Témoignages : les œuvres de Dieu, mises en avant */}
      {star && (
        <section className="container-page mb-10" aria-labelledby="temoignages-titre">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="temoignages-titre" className="section-title">Les œuvres de Dieu parmi nous</h2>
              <p className="text-slate-600">Des témoignages relus par le comité MSA et reliés aux Écritures.</p>
            </div>
            <Link href="/temoignages" className="text-sm font-semibold text-msa-sky hover:underline">Tous les témoignages ({testimonies.length}) →</Link>
          </div>
          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-start">
            <FeaturedTestimony t={star} church={churches.find((c) => c.id === star.churchId)} category={categories.find((c) => c.id === star.categoryIds[0])} verseText={starVerseText} />
            <div className="flex flex-col gap-3">
              {others.map((t) => (
                <TestimonyCard key={t.id} t={t} church={churches.find((c) => c.id === t.churchId)} category={categories.find((c) => c.id === t.categoryIds[0])} />
              ))}
              <Link href="/temoignages/soumettre" className="card flex items-center justify-between gap-3 border-2 border-dashed border-msa-gold/50 bg-msa-gold/5 p-4 font-semibold text-msa-deep transition hover:bg-msa-gold/10">
                <span>Dieu a agi dans votre vie ? <span className="block text-sm font-normal text-slate-600">Partagez votre témoignage</span></span>
                <span aria-hidden className="text-2xl text-msa-gold">→</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="container-page grid gap-8 lg:grid-cols-[1fr_340px]">
        {/* Extraits récents */}
        <section>
          <SectionHeader title="Extraits récents" href="/extraits" linkLabel="Voir tous les extraits" />
          <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
          {featuredClip && <ClipCard c={featuredClip} large speakerName={speakers.find((s) => s.id === featuredClip.speakerId)?.name} />}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-1 md:content-start">
            {clips.filter((c) => c.id !== featuredClip?.id).slice(0, 2).map((c) => <ClipCard key={c.id} c={c} />)}
          </div>
          </div>
        </section>

        {/* Colonne latérale */}
        <aside className="space-y-6">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-msa-blue via-msa-deep to-msa-deep p-6 text-white shadow-card">
            <div className="absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-msa-gold/30 blur-3xl" />
            <p className="flex items-center gap-2 text-lg font-semibold"><BookOpen className="h-6 w-6" /> Verset du jour</p>
            <blockquote className="scripture mt-4 text-center text-xl font-semibold">« {verseText} »</blockquote>
            <p className="mt-3 text-center"><span className="chip bg-msa-gold/90 px-3 text-sm text-msa-deep">{formatRef(verse)}</span></p>
            <Link href={refHref(verse)} className="btn mt-5 w-full bg-white/10 ring-1 ring-white/40 hover:bg-white/20">Lire dans la Bible →</Link>
          </div>
          <HomeReadingPlan plans={getReadingPlans().map((p) => ({ slug: p.slug, title: p.title, totalDays: p.totalDays }))} />
        </aside>
      </div>

      <div className="container-page mt-10 grid gap-8 lg:grid-cols-2">
        <section>
          <SectionHeader title="Actualités MSA" href="/news" linkLabel="Voir toutes les actualités" />
          <div className="grid gap-4 sm:grid-cols-2">
            {topNews && <NewsCard n={topNews} label={newsCategoryLabel(topNews.category)} featured />}
            <div className="card divide-y divide-slate-100 p-2">
              {otherNews.slice(0, 3).map((n) => <NewsCard key={n.id} n={n} label={newsCategoryLabel(n.category)} />)}
            </div>
          </div>
        </section>
        <section>
          <SectionHeader title="Prochains programmes" href="/programmes" linkLabel="Tous les programmes" />
          <div className="card divide-y divide-slate-100 p-2">
            {upcoming.slice(0, 4).map((e) => <EventRow key={e.id} e={e} />)}
          </div>
          {speaker && <p className="mt-3 text-sm text-slate-500">Programmes animés par <Link className="text-msa-sky underline" href={`/intervenants/${speaker.slug}`}>{speaker.name}</Link> et les intervenants invités.</p>}
        </section>
      </div>

      {lesson && (
        <div className="container-page mt-10">
          <Link href={`/lecons/${lesson.id}`} className="group flex flex-col gap-4 rounded-2xl border-2 border-msa-gold/50 bg-gradient-to-br from-msa-gold/15 via-white to-white p-6 sm:flex-row sm:items-center">
            <MessageSquareQuote className="h-10 w-10 shrink-0 text-msa-gold" />
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-msa-violet">Leçons du culte · question de la semaine</p>
              <p className="mt-1 text-xl font-bold text-msa-deep">{lesson.title}</p>
              <p className="mt-1 text-sm text-slate-600">{lesson.answerCount > 0 ? `${lesson.answerCount} leçon${lesson.answerCount > 1 ? "s" : ""} déjà partagée${lesson.answerCount > 1 ? "s" : ""}. ` : ""}Proposez la vôtre et votez pour celles qui vous édifient.</p>
            </div>
            <span className="btn btn-gold">Je participe</span>
          </Link>
        </div>
      )}

      <div className={`container-page ${lesson ? "mt-4" : "mt-10"}`}>
        <Link href="/comprendre" className="group flex flex-col gap-4 overflow-hidden rounded-2xl bg-gradient-to-br from-msa-deep via-msa-blue to-msa-violet p-6 text-white sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-msa-gold">Méthode d&apos;enseignement biblique</p>
            <p className="mt-1 text-xl font-bold">Comprendre la Bible</p>
            <p className="mt-1 max-w-2xl text-white/80">De la vision globale à la révélation des principes : la Bible entière, les deux Testaments, les groupes de livres et une fiche pour chacun des 66 livres.</p>
          </div>
          <span className="btn bg-white text-msa-deep group-hover:bg-msa-mist">Commencer</span>
        </Link>
      </div>

      <div className="container-page mt-4 mb-4 grid gap-4 md:grid-cols-3">
        <Link href="/priere" className="card group flex gap-4 p-5 transition hover:shadow-lg">
          <HandHeart className="h-9 w-9 shrink-0 text-msa-violet" />
          <div><p className="font-semibold text-msa-deep group-hover:underline">Sujets de prière</p><p className="text-sm text-slate-600">Partagez vos besoins et priez pour les membres : « Je prie pour toi ».</p></div>
        </Link>
        <Link href="/ecouter" className="card group flex gap-4 p-5 transition hover:shadow-lg">
          <Headphones className="h-9 w-9 shrink-0 text-msa-sky" />
          <div><p className="font-semibold text-msa-deep group-hover:underline">Écouter les prédications</p><p className="text-sm text-slate-600">En audio, écran éteint, en voiture ou en marchant.</p></div>
        </Link>
        <Link href="/dons" className="card group flex gap-4 bg-gradient-to-br from-msa-gold/15 to-white p-5 transition hover:shadow-lg">
          <Heart className="h-9 w-9 shrink-0 text-msa-gold" />
          <div><p className="font-semibold text-msa-deep group-hover:underline">Dons et offrandes</p><p className="text-sm text-slate-600">Soutenir l&apos;œuvre de la MSA (Mobile Money, carte).</p></div>
        </Link>
      </div>
    </>
  );
}
