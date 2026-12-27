import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BookOpen, ChevronLeft, ChevronRight, Lightbulb } from "lucide-react";
import { BOOKS, bookBySlug } from "@/lib/bible/books";
import { getTeaching, teachingByKey } from "@/lib/teaching/data";
import { BOOK_SECTIONS, GROUP_COLORS, groupBooks, groupOf, MODULE, type BookContent } from "@/lib/teaching/structure";
import { RefInline, RefText } from "@/components/teaching/RefText";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = bookBySlug((await params).slug);
  if (!b) return {};
  const e = await getTeaching<BookContent>("livre", b.osis);
  return { title: `${b.name} — ${MODULE.title}`, description: e ? [e.subtitle, e.content.centralIdea].filter(Boolean).join(". ").slice(0, 160) : `Fiche du livre ${b.name}.` };
}

export default async function BookSheet({ params }: Props) {
  const book = bookBySlug((await params).slug);
  if (!book) notFound();
  const [e, published] = await Promise.all([getTeaching<BookContent>("livre", book.osis), teachingByKey("livre")]);
  const group = groupOf(book);
  const color = GROUP_COLORS[group.key];
  const c = e?.content;
  const filled = BOOK_SECTIONS.filter((s) => c?.sections?.[s.key]?.trim());
  const prev = BOOKS[book.order - 2];
  const next = BOOKS[book.order];

  return (
    <article>
      <header className="text-white" style={{ background: `linear-gradient(135deg, #071D4D, ${color})` }}>
        <div className="container-page py-10">
          <nav className="text-sm text-white/70" aria-label="Fil d'Ariane">
            <Link href="/comprendre" className="hover:text-white">{MODULE.title}</Link> ›{" "}
            <Link href={`/comprendre/groupes/${group.key}`} className="hover:text-white">{group.name}</Link>
          </nav>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{book.name}</h1>
          <p className="mt-1 text-white/80">{book.chapters} chapitre{book.chapters > 1 ? "s" : ""} · {group.name} · {book.testament === "AT" ? "Ancien Testament" : "Nouveau Testament"}</p>
          {e?.subtitle && <p className="mt-3 text-xl font-semibold text-msa-gold">{e.subtitle}</p>}
          {e?.summary && <p className="mt-1 max-w-2xl text-white/90">{e.summary}</p>}
          <Link href={`/bible/${book.slug}/1`} className="btn mt-5 bg-white text-msa-deep hover:bg-msa-mist"><BookOpen className="h-4 w-4" /> Lire {book.name}</Link>
        </div>
      </header>

      <div className="container-page grid gap-8 py-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-6">
          {c?.centralIdea && (
            <div className="flex gap-3 rounded-2xl p-5 ring-1" style={{ background: `${color}0f`, borderColor: color, boxShadow: `inset 4px 0 0 ${color}` }}>
              <Lightbulb className="mt-0.5 h-5 w-5 shrink-0" style={{ color }} />
              <p><span className="font-semibold text-msa-deep">Idée centrale : </span><RefInline text={c.centralIdea} /></p>
            </div>
          )}

          {filled.map((s) => (
            <section key={s.key} className="card p-6">
              <h2 className="flex items-baseline gap-3 text-lg font-bold text-msa-deep">
                <span className="text-sm font-bold" style={{ color }}>{String(BOOK_SECTIONS.indexOf(s) + 1).padStart(2, "0")}</span>{s.title}
              </h2>
              <RefText text={c!.sections[s.key]} className="mt-2 text-slate-700" />
            </section>
          ))}

          {c?.principles && c.principles.length > 0 && (
            <section className="card overflow-hidden">
              <h2 className="px-6 pt-5 text-lg font-bold text-msa-deep">Principes</h2>
              <div className="overflow-x-auto">
                <table className="mt-3 w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500"><tr><th className="px-6 py-2 font-semibold">Principe</th><th className="px-3 py-2 font-semibold">Référence</th><th className="px-6 py-2 font-semibold">Enseignement</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {c.principles.map((p, i) => (
                      <tr key={i}><td className="px-6 py-2.5 font-semibold" style={{ color }}>{p.principle}</td><td className="whitespace-nowrap px-3 py-2.5"><RefInline text={p.ref} /></td><td className="px-6 py-2.5 text-slate-700"><RefInline text={p.teaching} /></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {c?.connections && c.connections.length > 0 && (
            <section className="card overflow-hidden">
              <h2 className="px-6 pt-5 text-lg font-bold text-msa-deep">Les connexions avec {book.testament === "AT" ? "le Nouveau Testament" : "l'Ancien Testament"}</h2>
              <ul className="mt-3 divide-y divide-slate-100">
                {c.connections.map((x, i) => (
                  <li key={i} className="grid gap-1 px-6 py-3 text-sm sm:grid-cols-[1fr_auto_1.3fr] sm:items-center sm:gap-4">
                    <span className="font-medium text-slate-700"><RefInline text={x.from} /></span>
                    <ChevronRight className="hidden h-4 w-4 text-slate-300 sm:block" />
                    <span><span className="font-medium text-msa-deep"><RefInline text={x.to} /></span>{x.ref && <> — <RefInline text={x.ref} /></>}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(!e || filled.length < BOOK_SECTIONS.length) && (
            <section className="rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-200">
              <h2 className="font-semibold text-msa-deep">{e ? "Rubriques en préparation" : "Fiche en préparation"}</h2>
              <p className="mt-1 text-sm text-slate-600">Chaque livre est étudié selon les mêmes 14 rubriques{e ? " ; celles-ci seront ajoutées par l'équipe" : " ; cette fiche est en cours de rédaction par l'équipe"}.</p>
              <ol className="mt-3 grid gap-x-6 gap-y-1 text-sm text-slate-500 sm:grid-cols-2">
                {BOOK_SECTIONS.filter((s) => !filled.includes(s)).map((s) => (
                  <li key={s.key}><span className="font-medium text-slate-600">{String(BOOK_SECTIONS.indexOf(s) + 1).padStart(2, "0")} {s.title}</span> — {s.hint}</li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <h2 className="font-semibold" style={{ color }}>{group.name}</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {groupBooks(group).map((b) => (
                <li key={b.osis}>
                  <Link href={`/comprendre/livres/${b.slug}`} aria-current={b.osis === book.osis ? "page" : undefined}
                    className={`flex items-center justify-between rounded-lg px-2 py-1 ${b.osis === book.osis ? "bg-msa-mist font-semibold text-msa-deep" : "text-slate-600 hover:bg-slate-50"}`}>
                    {b.name}{published.has(b.osis) && <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-label="fiche disponible" />}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <nav className="flex justify-between gap-2 text-sm" aria-label="Livres">
            {prev ? <Link className="btn btn-ghost px-3" href={`/comprendre/livres/${prev.slug}`}><ChevronLeft className="h-4 w-4" />{prev.name}</Link> : <span />}
            {next && <Link className="btn btn-ghost px-3" href={`/comprendre/livres/${next.slug}`}>{next.name}<ChevronRight className="h-4 w-4" /></Link>}
          </nav>
          <Link href="/comprendre/charte" className="block text-sm text-msa-sky hover:underline">Notre charte doctrinale et méthodologique</Link>
        </aside>
      </div>
    </article>
  );
}
