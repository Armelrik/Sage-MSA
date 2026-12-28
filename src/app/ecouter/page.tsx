import Image from "next/image";
import Link from "next/link";
import { Headphones, Radio } from "lucide-react";
import { getClips, getSpeakers } from "@/lib/data";
import { ListenButton } from "@/components/AudioPlayer";
import { CLIP_KIND_LABELS } from "@/lib/labels";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Écouter les prédications", description: "Les prédications du réseau MSA en audio, à écouter écran éteint." };
export const revalidate = 60;

export default async function ListenPage() {
  const [clips, speakers] = await Promise.all([getClips(), getSpeakers()]);
  const audio = clips.filter((c) => c.audioUrl);
  return (
    <div className="container-page py-8">
      <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-msa-violet"><Headphones className="h-4 w-4" /> Audio</p>
      <h1 className="section-title mt-1">Écouter les prédications</h1>
      <Link href="/radio" className="card mt-5 flex items-center gap-4 p-4 hover:shadow-md">
        <span className="rounded-full bg-red-600 p-2.5 text-white"><Radio className="h-5 w-5" /></span>
        <span className="flex-1"><b className="text-msa-deep">Radio MSA</b><span className="block text-sm text-slate-600">Prédications, louange et enseignements en continu.</span></span>
        <span className="text-sm font-semibold text-msa-blue">Écouter →</span>
      </Link>
      <p className="mt-4 max-w-2xl text-slate-600">En voiture, en marchant, écran éteint : la lecture continue pendant que vous naviguez sur le site. Dans l&apos;application, elle continue aussi téléphone verrouillé.</p>
      {audio.length === 0 ? <p className="card mt-8 p-8 text-center text-slate-500">Les prédications audio arrivent bientôt.</p> : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">{audio.map((c) => {
          const speaker = speakers.find((s) => s.id === c.speakerId)?.name ?? "MSA";
          return (
            <li key={c.id} className="card flex gap-4 p-4">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl"><Image src={c.cover} alt="" fill className="object-cover" sizes="96px" /></div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-500">{CLIP_KIND_LABELS[c.kind]} · {formatDate(c.date, { day: "numeric", month: "short", year: "numeric" })}</p>
                <Link href={`/extraits/${c.slug}`} className="mt-1 line-clamp-2 font-semibold text-msa-deep hover:underline">{c.title}</Link>
                <p className="text-sm text-slate-500">{speaker}</p>
                <ListenButton className="btn btn-gold mt-2 px-4 py-1.5 text-sm" track={{ id: c.id, slug: c.slug, title: c.title, artist: speaker, cover: c.cover, src: c.audioUrl! }} />
              </div>
            </li>
          );
        })}</ul>
      )}
    </div>
  );
}
