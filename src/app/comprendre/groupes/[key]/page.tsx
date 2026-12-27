import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTeaching, teachingByKey } from "@/lib/teaching/data";
import { GROUP_COLORS, GROUP_SECTIONS, GROUPS, groupBooks, groupByKey, MODULE, type BookContent, type GroupContent } from "@/lib/teaching/structure";
import { RefText } from "@/components/teaching/RefText";

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = groupByKey((await params).key);
  return g ? { title: `${g.name} — ${MODULE.title}` } : {};
}

export default async function GroupPage({ params }: Props) {
  const g = groupByKey((await params).key);
  if (!g) notFound();
  const [e, books] = await Promise.all([getTeaching<GroupContent>("groupe", g.key), teachingByKey("livre")]);
  const color = GROUP_COLORS[g.key];
  const sections = GROUP_SECTIONS.filter((s) => e?.content.sections?.[s.key]?.trim());
  const idx = GROUPS.indexOf(g);
  const list = groupBooks(g);

  return (
    <article>
      <header className="text-white" style={{ background: `linear-gradient(135deg, #071D4D, ${color})` }}>
        <div className="container-page py-10">
          <nav className="text-sm text-white/70"><Link href="/comprendre#groupes" className="hover:text-white">{MODULE.title}</Link> › Groupes de livres</nav>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{g.name}</h1>
          <p className="mt-1 text-white/80">{list.length} livre{list.length > 1 ? "s" : ""} · {g.testament === "AT" ? "Ancien Testament" : "Nouveau Testament"}</p>
          {e?.content.dimension && <p className="mt-3 text-xl font-semibold text-msa-gold">{e.content.dimension}</p>}
          {e?.summary && <RefText text={e.summary} className="mt-2 max-w-2xl text-white/90" />}
        </div>
      </header>
      <div className="container-page space-y-6 py-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((b) => {
            const f = books.get(b.osis);
            const idea = (f?.content as BookContent | undefined)?.centralIdea;
            return (
              <Link key={b.osis} href={`/comprendre/livres/${b.slug}`} className="card p-4 hover:ring-msa-sky" style={f ? { boxShadow: `inset 4px 0 0 ${color}` } : undefined}>
                <span className="font-bold text-msa-deep">{b.name}</span> <span className="text-xs text-slate-400">· {b.chapters} ch.</span>
                <span className="mt-1 block text-sm text-slate-600">{f?.subtitle || (f ? idea : "Fiche en préparation")}</span>
              </Link>
            );
          })}
        </div>
        {sections.map((s) => (
          <section key={s.key} className="card p-6">
            <h2 className="text-lg font-bold text-msa-deep">{s.title}</h2>
            <RefText text={e!.content.sections[s.key]} className="mt-2 text-slate-700" />
          </section>
        ))}
        {sections.length < GROUP_SECTIONS.length && (
          <p className="rounded-2xl bg-slate-50 p-5 text-sm text-slate-600 ring-1 ring-slate-200">
            En préparation : {GROUP_SECTIONS.filter((s) => !sections.includes(s)).map((s) => s.title.toLowerCase()).join(", ")}.
          </p>
        )}
        <nav className="flex justify-between gap-2 text-sm">
          {idx > 0 ? <Link className="btn btn-ghost" href={`/comprendre/groupes/${GROUPS[idx - 1].key}`}>← {GROUPS[idx - 1].name}</Link> : <span />}
          {idx < GROUPS.length - 1 && <Link className="btn btn-ghost" href={`/comprendre/groupes/${GROUPS[idx + 1].key}`}>{GROUPS[idx + 1].name} →</Link>}
        </nav>
      </div>
    </article>
  );
}
