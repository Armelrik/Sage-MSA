import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CalendarDays, MapPin, Mic } from "lucide-react";
import { getCategories, getChurch, getChurches, getClips, getEvent, getSpeakers, getTestimonies, getNews } from "@/lib/data";
import { ClipCard, TestimonyCard, NewsCard } from "@/components/cards";
import { formatDate, formatTime } from "@/lib/format";
import { newsCategoryLabel } from "@/lib/data";
import { TrackView } from "@/components/TrackView";
import { RegisterBox } from "@/components/RegisterBox";
import { getSession } from "@/lib/auth";
import { myRegistration } from "@/lib/community";
import { isRegistrationOpen } from "@/lib/registration";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getEvent((await params).slug);
  return e ? { title: e.name, description: e.description, openGraph: { images: e.poster ? [e.poster] : [] } } : {};
}

export default async function EventPage({ params }: Props) {
  const e = await getEvent((await params).slug);
  if (!e) notFound();
  const [church, speakers, clips, testimonies, churches, categories, news] = await Promise.all([
    e.churchId ? getChurch(e.churchId) : undefined, getSpeakers(), getClips(), getTestimonies({ event: e.id }), getChurches(), getCategories(), getNews(),
  ]);
  const session = await getSession();
  const mine = e.registrationOpen ? await myRegistration(session, e.id) : null;
  const upcoming = new Date(e.endsAt ?? e.startsAt).getTime() >= Date.now() && e.status !== "annule";
  const eventSpeakers = speakers.filter((s) => e.speakerIds.includes(s.id));
  const eventClips = clips.filter((c) => c.eventId === e.id);
  const eventNews = news.filter((n) => n.eventId === e.id);
  return (
    <div className="container-page py-8">
      <TrackView entity="event" slug={e.slug} />
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-gradient-to-br from-msa-blue to-msa-violet shadow-card">
          {e.poster && <Image src={e.poster} alt={`Affiche — ${e.name}`} fill className="object-cover" priority sizes="(min-width:1024px) 60vw, 100vw" />}
        </div>
        <div>
          {e.series && <p className="text-sm font-semibold uppercase text-msa-violet">{e.series}</p>}
          <h1 className="mt-1 text-3xl font-bold text-msa-deep">{e.name}</h1>
          {e.theme && <p className="mt-2 text-lg">Thème : <strong>{e.theme}</strong></p>}
          <ul className="mt-5 space-y-2 text-slate-700">
            <li className="flex items-center gap-2"><CalendarDays className="h-5 w-5 text-msa-sky" /> {formatDate(e.startsAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}{e.endsAt && e.endsAt.slice(0, 10) !== e.startsAt.slice(0, 10) ? ` → ${formatDate(e.endsAt, { day: "numeric", month: "long" })}` : ""} · {formatTime(e.startsAt)} GMT</li>
            <li className="flex items-center gap-2"><MapPin className="h-5 w-5 text-msa-sky" /> {e.venue}, {e.city} ({e.country})</li>
            {church && <li>Organisé par <Link className="text-msa-sky underline" href={`/eglises/${church.slug}`}>{church.name}</Link></li>}
            {e.externalOrganizer && <li>Organisateur : {e.externalOrganizer}</li>}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {eventSpeakers.map((s) => <Link key={s.id} href={`/intervenants/${s.slug}`} className="chip chip-off gap-1"><Mic className="h-4 w-4" /> {s.name}</Link>)}
          </div>
          <p className="mt-5 leading-7 text-slate-700">{e.description}</p>
          {e.sessions && (
            <div className="mt-5">
              <p className="mb-2 font-semibold">Sessions</p>
              <div className="flex flex-wrap gap-2">{e.sessions.map((s) => <span key={s.date} className="chip bg-msa-mist">{s.label}</span>)}</div>
            </div>
          )}
          {e.registrationOpen && upcoming ? (
            <RegisterBox slug={e.slug} open={isRegistrationOpen(e)} loggedIn={Boolean(session && !session.demo)} maxSeats={e.maxSeats ?? 5}
              seatsLeft={e.capacity ? Math.max(e.capacity - (e.seatsTaken ?? 0), 0) : null} mine={mine} />
          ) : upcoming && (
            <a href={`/programmes/${e.slug}/calendrier`} className="btn btn-ghost mt-6">Ajouter à mon agenda</a>
          )}
        </div>
      </div>
      {eventClips.length > 0 && <section className="mt-12"><h2 className="section-title mb-4">Prédications et extraits</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{eventClips.map((c) => <ClipCard key={c.id} c={c} />)}</div></section>}
      {testimonies.length > 0 && <section className="mt-12"><h2 className="section-title mb-4">Témoignages liés</h2><div className="grid gap-4 md:grid-cols-2">{testimonies.map((t) => <TestimonyCard key={t.id} t={t} church={churches.find((c) => c.id === t.churchId)} category={categories.find((c) => c.id === t.categoryIds[0])} />)}</div></section>}
      {eventNews.length > 0 && <section className="mt-12"><h2 className="section-title mb-4">Annonces</h2><div className="card max-w-2xl p-2">{eventNews.map((n) => <NewsCard key={n.id} n={n} label={newsCategoryLabel(n.category)} />)}</div></section>}
    </div>
  );
}
