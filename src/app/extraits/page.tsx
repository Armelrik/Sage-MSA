import { ClipCard, PageHero } from "@/components/cards";
import { FilterChips } from "@/components/FilterChips";
import { getClips, getSpeakers } from "@/lib/data";

export const metadata = { title: "Extraits", description: "Prédications, services prophétiques et enseignements MSA." };

const KINDS = [
  { value: "predication", label: "Prédications" },
  { value: "service_prophetique", label: "Services prophétiques" },
  { value: "enseignement", label: "Enseignements" },
  { value: "priere", label: "Prière" },
  { value: "moment_fort", label: "Moments forts" },
  { value: "temoignage_video", label: "Témoignages vidéo" },
];

export default async function ClipsPage({ searchParams }: { searchParams: Promise<{ type?: string; intervenant?: string; q?: string }> }) {
  const sp = await searchParams;
  const [clips, speakers] = await Promise.all([getClips(), getSpeakers()]);
  const needle = sp.q?.toLowerCase();
  const list = clips.filter((c) =>
    (!sp.type || c.kind === sp.type) &&
    (!sp.intervenant || speakers.find((s) => s.slug === sp.intervenant)?.id === c.speakerId) &&
    (!needle || `${c.title} ${c.description}`.toLowerCase().includes(needle)));
  return (
    <>
      <PageHero title="Extraits" subtitle="La bibliothèque audiovisuelle des prédications, services prophétiques et enseignements du ministère.">
        <form className="mt-6 flex max-w-xl gap-2" role="search">
          <input name="q" defaultValue={sp.q} placeholder="Rechercher une prédication…" className="input bg-white/95 text-msa-ink" />
          <button className="btn btn-gold">Rechercher</button>
        </form>
      </PageHero>
      <div className="container-page py-6">
        <FilterChips param="type" all="Tous" options={KINDS} current={sp.type} />
        <div className="mt-2"><FilterChips param="intervenant" all="Tous les intervenants" options={speakers.map((s) => ({ value: s.slug, label: s.name }))} current={sp.intervenant} small /></div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((c) => <ClipCard key={c.id} c={c} speakerName={speakers.find((s) => s.id === c.speakerId)?.name} />)}
        </div>
        {!list.length && <p className="py-12 text-center text-slate-500">Aucun extrait ne correspond.</p>}
      </div>
    </>
  );
}
