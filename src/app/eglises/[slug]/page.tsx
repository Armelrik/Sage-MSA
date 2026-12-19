import { notFound } from "next/navigation";
import { getCategories, getChurch, getChurches, getClips, getEvents, getNews, getTestimonies, newsCategoryLabel } from "@/lib/data";
import { ClipCard, EventRow, NewsCard, PageHero, TestimonyCard } from "@/components/cards";
import { TrackView } from "@/components/TrackView";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const c = await getChurch((await params).slug);
  return c ? { title: c.name, description: c.description } : {};
}

export default async function ChurchPage({ params }: Props) {
  const c = await getChurch((await params).slug);
  if (!c) notFound();
  const [testimonies, events, clips, news, , categories] = await Promise.all([getTestimonies({ church: c.slug }), getEvents(), getClips(), getNews(), getChurches(), getCategories()]);
  const myEvents = events.filter((e) => e.churchId === c.id);
  const myClips = clips.filter((x) => x.churchId === c.id);
  const myNews = news.filter((n) => n.churchId === c.id);
  return (
    <>
      <TrackView entity="church" slug={c.slug} />
      <PageHero title={c.name} subtitle={`${c.city}, ${c.country} — ${c.description}`} />
      <div className="container-page grid gap-10 py-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-10">
          <section>
            <h2 className="section-title mb-4">Témoignages ({testimonies.length})</h2>
            <div className="grid gap-4 md:grid-cols-2">{testimonies.map((t) => <TestimonyCard key={t.id} t={t} church={c} category={categories.find((x) => x.id === t.categoryIds[0])} />)}</div>
            {!testimonies.length && <p className="text-slate-500">Aucun témoignage publié pour cette assemblée.</p>}
          </section>
          {myClips.length > 0 && <section><h2 className="section-title mb-4">Extraits</h2><div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{myClips.slice(0, 6).map((x) => <ClipCard key={x.id} c={x} />)}</div></section>}
        </div>
        <aside className="space-y-6">
          <div><h2 className="section-title mb-3">Programmes</h2><div className="card divide-y divide-slate-100 p-2">{myEvents.slice(0, 6).map((e) => <EventRow key={e.id} e={e} />)}{!myEvents.length && <p className="p-3 text-sm text-slate-500">Aucun programme.</p>}</div></div>
          {myNews.length > 0 && <div><h2 className="section-title mb-3">Actualités</h2><div className="card p-2">{myNews.map((n) => <NewsCard key={n.id} n={n} label={newsCategoryLabel(n.category)} />)}</div></div>}
        </aside>
      </div>
    </>
  );
}
