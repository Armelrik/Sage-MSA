import { NewsCard, PageHero } from "@/components/cards";
import { FilterChips } from "@/components/FilterChips";
import { getNews, NEWS_CATEGORIES, newsCategoryLabel, getChurches } from "@/lib/data";

export const metadata = { title: "News MSA", description: "Actualités, annonces et communications officielles de la Maison de Sagesse et d'Adoration." };

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ categorie?: string; eglise?: string }> }) {
  const sp = await searchParams;
  const [news, churches] = await Promise.all([getNews(), getChurches()]);
  const churchId = churches.find((c) => c.slug === sp.eglise)?.id;
  const list = news.filter((n) => (!sp.categorie || n.category === sp.categorie) && (!sp.eglise || n.churchId === churchId));
  const [first, ...rest] = list;
  return (
    <>
      <PageHero title="News MSA" subtitle="Les communications officielles de l'équipe éditoriale centrale MSA." />
      <div className="container-page py-6">
        <FilterChips param="categorie" all="Toutes" options={NEWS_CATEGORIES.map((c) => ({ value: c.slug, label: c.name }))} current={sp.categorie} />
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          {first && <NewsCard n={first} label={newsCategoryLabel(first.category)} featured />}
          <div className="card divide-y divide-slate-100 p-2">
            {rest.map((n) => <NewsCard key={n.id} n={n} label={newsCategoryLabel(n.category)} />)}
            {!rest.length && <p className="p-4 text-sm text-slate-500">Pas d&apos;autre actualité dans cette catégorie.</p>}
          </div>
        </div>
        {!list.length && <p className="py-12 text-center text-slate-500">Aucune actualité.</p>}
      </div>
    </>
  );
}
