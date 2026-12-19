import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getChurches, getClips, getEvents, getSpeaker, getTestimonies } from "@/lib/data";
import { ClipCard, EventRow, TestimonyCard } from "@/components/cards";
import { TrackView } from "@/components/TrackView";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const s = await getSpeaker((await params).slug);
  return s ? { title: s.name, description: s.bio } : {};
}

export default async function SpeakerPage({ params }: Props) {
  const s = await getSpeaker((await params).slug);
  if (!s) notFound();
  const [events, clips, testimonies, churches, categories] = await Promise.all([getEvents(), getClips(), getTestimonies({ speaker: s.id }), getChurches(), getCategories()]);
  const myEvents = events.filter((e) => e.speakerIds.includes(s.id));
  const myClips = clips.filter((c) => c.speakerId === s.id);
  return (
    <div className="container-page py-8">
      <TrackView entity="speaker" slug={s.slug} />
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <div className="relative h-32 w-32 overflow-hidden rounded-full bg-msa-blue ring-4 ring-msa-gold/60">
          {s.photo && <Image src={s.photo} alt={s.name} fill className="object-cover" sizes="128px" />}
        </div>
        <div>
          <h1 className="text-3xl font-bold text-msa-deep">{s.name}</h1>
          <p className="text-slate-600">{s.role} · {s.ministry} · {s.country}</p>
          <p className="mt-3 max-w-3xl leading-7">{s.bio}</p>
        </div>
      </div>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="section-title mb-4">Prédications et extraits ({myClips.length})</h2>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{myClips.map((c) => <ClipCard key={c.id} c={c} />)}</div>
        </section>
        <aside>
          <h2 className="section-title mb-4">Programmes ({myEvents.length})</h2>
          <div className="card divide-y divide-slate-100 p-2">{myEvents.map((e) => <EventRow key={e.id} e={e} />)}</div>
          <p className="mt-2 text-xs text-slate-500">Y compris les invitations extérieures.</p>
        </aside>
      </div>
      {testimonies.length > 0 && (
        <section className="mt-10">
          <h2 className="section-title mb-4">Témoignages associés</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{testimonies.map((t) => <TestimonyCard key={t.id} t={t} church={churches.find((c) => c.id === t.churchId)} category={categories.find((c) => c.id === t.categoryIds[0])} />)}</div>
        </section>
      )}
      <Link href="/extraits" className="mt-8 inline-block text-msa-sky underline">Toute la bibliothèque des extraits</Link>
    </div>
  );
}
