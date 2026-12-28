import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BadgeCheck, Building2, CalendarDays, Mic, ShieldAlert } from "lucide-react";
import { publicTestimonyPhotos } from "@/lib/storage";
import { hasDatabase } from "@/lib/db";
import { getCategories, getChurch, getChurches, getClip, getEvent, getPassageText, getPublishedTestimonies, getSpeaker, getTestimony, relatedTestimonies } from "@/lib/data";
import { ShareTestimonyBand } from "@/components/TestimonySpotlight";
import { CategoryPill, ClipCard, TestimonyCard, VerseLink } from "@/components/cards";
import { ShareButton } from "@/components/ShareButton";
import { formatRef } from "@/lib/bible/refs";
import { formatDate } from "@/lib/format";
import { versionByCode } from "@/lib/bible/text";
import { TrackView } from "@/components/TrackView";

type Props = { params: Promise<{ slug: string }> };

const ASSOCIATION_LABELS: Record<string, string> = {
  predication: "Verset communiqué pendant une prédication",
  service_prophetique: "Verset communiqué pendant un service prophétique",
  personnel: "Verset reçu ou médité personnellement",
  priere: "Verset évoqué pendant un temps de prière",
  a_posteriori: "Verset associé après l'événement",
  autre: "Autre association",
};

const QUALIFICATION_LABELS = { soumis: "Témoignage soumis", verifie: "Témoignage vérifié", documente: "Témoignage documenté", publie: "Témoignage publié" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTestimony((await params).slug);
  if (!t) return {};
  return { title: t.title, description: t.summary, openGraph: { title: t.title, description: t.summary, type: "article" } };
}

export default async function TestimonyPage({ params }: Props) {
  const t = await getTestimony((await params).slug);
  if (!t) notFound();
  const [church, event, speaker, categories, clips, verseTexts, all, churches] = await Promise.all([
    getChurch(t.churchId), t.eventId ? getEvent(t.eventId) : undefined, t.speakerId ? getSpeaker(t.speakerId) : undefined,
    getCategories(), Promise.all(t.clipIds.map(getClip)), Promise.all(t.verses.map((v) => getPassageText(v.version, v))),
    getPublishedTestimonies(), getChurches(),
  ]);
  const related = relatedTestimonies(t, all);
  const cats = categories.filter((c) => t.categoryIds.includes(c.id));
  const photos = hasDatabase() ? await publicTestimonyPhotos(t.id).catch(() => []) : [];

  return (
    <article className="container-page grid gap-10 py-8 lg:grid-cols-[1fr_360px]">
      <TrackView entity="testimony" slug={t.slug} />
      <div>
        <nav className="mb-4 text-sm text-slate-500"><Link href="/temoignages" className="hover:underline">Témoignages</Link> / {cats[0]?.name}</nav>
        <div className="flex flex-wrap gap-2">{cats.map((c, i) => <CategoryPill key={c.id} category={c} index={i} />)}</div>
        <h1 className="mt-3 text-3xl font-bold text-msa-deep sm:text-4xl">{t.title}</h1>
        <p className="mt-3 text-lg text-slate-600">{t.summary}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
          <span>Par <strong>{t.publicName}</strong></span>
          {church && <Link href={`/eglises/${church.slug}`} className="inline-flex items-center gap-1 hover:underline"><Building2 className="h-4 w-4" /> {church.name}</Link>}
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" /> Vécu le {formatDate(t.eventDate, { day: "numeric", month: "long", year: "numeric" })}</span>
          <span className="inline-flex items-center gap-1 text-emerald-700"><BadgeCheck className="h-4 w-4" /> {QUALIFICATION_LABELS[t.qualification]}</span>
        </div>
        <div className="mt-8 space-y-4 text-[1.05rem] leading-8">
          {t.story.map((p, i) => <p key={i} className={i === 0 && p.startsWith("Exemple de démonstration") ? "rounded-lg bg-amber-50 p-3 text-sm text-amber-900" : ""}>{p}</p>)}
        </div>

        {photos.length > 0 && (
          <div className={`mt-8 grid gap-3 ${photos.length > 1 ? "sm:grid-cols-2" : ""}`}>
            {photos.map((p) => (
              <figure key={p.url}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.caption ?? "Photo jointe au témoignage"} loading="lazy" className="w-full rounded-xl object-cover" />
                {p.caption && <figcaption className="mt-1 text-sm text-slate-500">{p.caption}</figcaption>}
              </figure>
            ))}
          </div>
        )}

        {t.verses.length > 0 && (
          <section className="mt-10">
            <h2 className="section-title mb-4">Écritures associées</h2>
            <div className="space-y-4">
              {t.verses.map((v, i) => (
                <div key={i} className="card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <VerseLink verse={v} version={v.version} />
                    <span className="text-xs text-slate-500">{versionByCode(v.version).name}</span>
                  </div>
                  {verseTexts[i] && <blockquote className="scripture mt-3 border-l-4 border-msa-gold pl-4">« {verseTexts[i]} »</blockquote>}
                  <p className="mt-2 text-sm text-slate-500">{ASSOCIATION_LABELS[v.association]}{v.note ? ` — ${v.note}` : ""}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <p className="mt-10 flex items-start gap-2 rounded-xl bg-msa-mist p-4 text-sm text-slate-600">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          Ce témoignage a été examiné par le comité MSA. Une validation éditoriale ne constitue pas une certification médicale ou une preuve scientifique.
        </p>

        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="section-title mb-4">D&apos;autres œuvres de Dieu</h2>
            <div className="grid gap-3">
              {related.map((r) => <TestimonyCard key={r.id} t={r} church={churches.find((c) => c.id === r.churchId)} category={categories.find((c) => c.id === r.categoryIds[0])} />)}
            </div>
          </section>
        )}
        <ShareTestimonyBand className="mt-10" />
      </div>

      <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        <ShareButton title={t.title} text={t.summary} entity="testimony" entityKey={t.id} />
        {event && (
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Programme</p>
            <Link href={`/programmes/${event.slug}`} className="mt-1 block font-semibold text-msa-deep hover:underline">{event.name}</Link>
            {event.series && <p className="text-sm text-slate-500">{event.series}</p>}
            {speaker && <Link href={`/intervenants/${speaker.slug}`} className="mt-2 inline-flex items-center gap-1 text-sm text-msa-sky"><Mic className="h-4 w-4" /> {speaker.name}</Link>}
          </div>
        )}
        {clips.filter(Boolean).map((c) => <ClipCard key={c!.id} c={c!} speakerName={speaker?.name} />)}
        {t.verses[0] && (
          <Link href={`/meditation/journal?ref=${encodeURIComponent(formatRef(t.verses[0]))}`} className="btn btn-ghost w-full">Méditer {formatRef(t.verses[0])}</Link>
        )}
      </aside>
    </article>
  );
}
