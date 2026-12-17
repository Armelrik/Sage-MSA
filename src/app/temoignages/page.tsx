import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHero, TestimonyCard } from "@/components/cards";
import { FilterChips } from "@/components/FilterChips";
import { getCategories, getChurches, getTestimonies } from "@/lib/data";

export const metadata = { title: "Témoignages", description: "Les œuvres de Dieu dans les assemblées du réseau MSA." };

type SP = Promise<{ categorie?: string; eglise?: string; q?: string }>;

export default async function TestimoniesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [testimonies, categories, churches] = await Promise.all([
    getTestimonies({ category: sp.categorie, church: sp.eglise, q: sp.q }), getCategories(), getChurches(),
  ]);
  return (
    <>
      <PageHero title="Témoignages" subtitle="Les œuvres de Dieu dans les assemblées MSA, reliées aux programmes, aux prédications et aux Écritures.">
        <form className="mt-6 flex max-w-xl gap-2" role="search">
          <input name="q" defaultValue={sp.q} placeholder="Rechercher un témoignage…" className="input bg-white/95 text-msa-ink" />
          {sp.categorie && <input type="hidden" name="categorie" value={sp.categorie} />}
          <button className="btn btn-gold">Rechercher</button>
        </form>
      </PageHero>
      <div className="container-page py-6">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <FilterChips param="categorie" all="Tous" options={categories.map((c) => ({ value: c.slug, label: c.name.replace(" et santé", "") }))} current={sp.categorie} />
        </div>
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <FilterChips param="eglise" all="Toutes les églises" options={churches.map((c) => ({ value: c.slug, label: c.name }))} current={sp.eglise} small />
          <Link href="/temoignages/soumettre" className="btn btn-primary ml-auto"><Plus className="h-4 w-4" /> Partager mon témoignage</Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {testimonies.map((t) => (
            <TestimonyCard key={t.id} t={t} church={churches.find((c) => c.id === t.churchId)} category={categories.find((c) => c.id === t.categoryIds[0])} />
          ))}
        </div>
        {!testimonies.length && <p className="py-12 text-center text-slate-500">Aucun témoignage ne correspond à ces critères.</p>}
      </div>
    </>
  );
}
