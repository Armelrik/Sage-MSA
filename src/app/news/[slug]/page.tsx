import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getArticle, getEvent, newsCategoryLabel } from "@/lib/data";
import { ShareButton } from "@/components/ShareButton";
import { formatDate } from "@/lib/format";
import { TrackView } from "@/components/TrackView";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = await getArticle((await params).slug);
  return n ? { title: n.title, description: n.subtitle, openGraph: { title: n.title, description: n.subtitle, images: [n.image], type: "article", publishedTime: n.publishedAt } } : {};
}

export default async function ArticlePage({ params }: Props) {
  const n = await getArticle((await params).slug);
  if (!n) notFound();
  const event = n.eventId ? await getEvent(n.eventId) : undefined;
  return (
    <article className="container-page max-w-4xl py-8">
      <TrackView entity="news" slug={n.slug} />
      <nav className="mb-4 text-sm text-slate-500"><Link href="/news" className="hover:underline">News MSA</Link> / {newsCategoryLabel(n.category)}</nav>
      <h1 className="text-3xl font-bold text-msa-deep sm:text-4xl">{n.title}</h1>
      <p className="mt-3 text-lg text-slate-600">{n.subtitle}</p>
      <p className="mt-3 text-sm text-slate-500">{n.author} · {formatDate(n.publishedAt, { day: "numeric", month: "long", year: "numeric" })}{n.updatedAt ? ` · mis à jour le ${formatDate(n.updatedAt)}` : ""}</p>
      <div className="relative mt-6 aspect-video overflow-hidden rounded-2xl shadow-card">
        <Image src={n.image} alt="" fill className="object-cover" sizes="(min-width:1024px) 900px, 100vw" priority />
      </div>
      <div className="mt-8 space-y-4 text-[1.05rem] leading-8">{n.body.map((p, i) => <p key={i}>{p}</p>)}</div>
      <div className="mt-8 flex flex-wrap gap-3">
        {event && <Link href={`/programmes/${event.slug}`} className="btn btn-ghost">Voir le programme</Link>}
        <div className="w-48"><ShareButton title={n.title} entity="news" entityKey={n.id} /></div>
      </div>
    </article>
  );
}
