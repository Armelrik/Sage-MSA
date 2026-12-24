import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { getClip, getEvent, getSpeaker, testimoniesForClip, getChurches, getCategories } from "@/lib/data";
import { TestimonyCard, VerseLink } from "@/components/cards";
import { ShareButton } from "@/components/ShareButton";
import { clipDuration, embedUrl, formatTimecode, watchUrl } from "@/lib/video";
import { formatDate } from "@/lib/format";
import { TrackView } from "@/components/TrackView";
import { ListenButton } from "@/components/AudioPlayer";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getClip((await params).slug);
  return c ? { title: c.title, description: c.description, openGraph: { title: c.title, description: c.description, images: [c.cover], type: "video.other" } } : {};
}

export default async function ClipPage({ params }: Props) {
  const c = await getClip((await params).slug);
  if (!c) notFound();
  const [speaker, event, testimonies, churches, categories] = await Promise.all([
    c.speakerId ? getSpeaker(c.speakerId) : undefined, c.eventId ? getEvent(c.eventId) : undefined, testimoniesForClip(c.id), getChurches(), getCategories(),
  ]);
  const embed = embedUrl(c.sourceUrl, c.startSeconds, c.endSeconds);
  const duration = clipDuration(c.startSeconds, c.endSeconds);

  return (
    <div className="container-page grid gap-8 py-8 lg:grid-cols-[1fr_360px]">
      <TrackView entity="clip" slug={c.slug} />
      <div>
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-black shadow-card">
          {embed ? (
            <iframe src={embed} title={c.title} className="h-full w-full" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
          ) : (
            <>
              <Image src={c.cover} alt="" fill className="object-cover opacity-80" sizes="(min-width:1024px) 60vw, 100vw" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/40 p-6 text-center text-white">
                <p className="font-semibold">Vidéo à relier</p>
                <p className="max-w-md text-sm text-white/80">L&apos;URL de la vidéo source n&apos;est pas encore renseignée par le responsable média. Elle s&apos;intégrera ici au minutage indiqué.</p>
              </div>
            </>
          )}
        </div>
        <h1 className="mt-6 text-2xl font-bold text-msa-deep sm:text-3xl">{c.title}</h1>
        <p className="mt-2 text-sm text-slate-500">
          {speaker && <Link href={`/intervenants/${speaker.slug}`} className="text-msa-sky hover:underline">{speaker.name}</Link>} · {formatDate(c.date, { day: "numeric", month: "long", year: "numeric" })}
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <span className="chip bg-msa-mist">{c.isFullVideo ? `Vidéo intégrale${c.fullDuration ? ` · ${c.fullDuration}` : ""}` : `Extrait référencé · ${formatTimecode(c.startSeconds)}${c.endSeconds ? ` → ${formatTimecode(c.endSeconds)}` : ""}${duration ? ` (${duration})` : ""}`}</span>
          <span className="chip bg-msa-mist capitalize">Source : {c.platform}</span>
          {embed && <a href={watchUrl(c.sourceUrl, c.startSeconds)} target="_blank" rel="noopener noreferrer" className="chip chip-off gap-1">Ouvrir sur la plateforme <ExternalLink className="h-3.5 w-3.5" /></a>}
        </div>
        {c.audioUrl && (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-msa-mist p-4">
            <ListenButton track={{ id: c.id, slug: c.slug, title: c.title, artist: speaker?.name ?? "MSA", cover: c.cover, src: c.audioUrl }} />
            <p className="text-sm text-slate-600">Version audio : continuez l&apos;écoute en naviguant sur le site ou écran éteint.</p>
          </div>
        )}
        <p className="mt-5 leading-7 text-slate-700">{c.description}</p>
        {c.verses.length > 0 && (
          <div className="mt-6">
            <h2 className="mb-2 font-semibold text-msa-deep">Références bibliques</h2>
            <div className="flex flex-wrap gap-2">{c.verses.map((v, i) => <VerseLink key={i} verse={v} />)}</div>
          </div>
        )}
        {testimonies.length > 0 && (
          <section className="mt-10">
            <h2 className="section-title mb-4">Témoignages associés</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {testimonies.map((t) => <TestimonyCard key={t.id} t={t} church={churches.find((x) => x.id === t.churchId)} category={categories.find((x) => x.id === t.categoryIds[0])} />)}
            </div>
          </section>
        )}
      </div>
      <aside className="space-y-4">
        <ShareButton title={c.title} entity="clip" entityKey={c.id} />
        {event && (
          <Link href={`/programmes/${event.slug}`} className="card block overflow-hidden">
            {event.poster && <div className="relative aspect-video"><Image src={event.poster} alt="" fill className="object-cover" sizes="360px" /></div>}
            <div className="p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Programme</p>
              <p className="font-semibold text-msa-deep">{event.name}</p>
            </div>
          </Link>
        )}
      </aside>
    </div>
  );
}
