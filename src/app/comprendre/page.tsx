import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, BookOpen, Compass, ScrollText } from "lucide-react";
import { findBook } from "@/lib/bible/books";
import { listTeaching } from "@/lib/teaching/data";
import { GROUP_COLORS, GROUPS, groupBooks, LEVELS, MODULE, type BibleContent, type TestamentContent, type ThemeContent } from "@/lib/teaching/structure";
import { RefInline, RefText } from "@/components/teaching/RefText";

export const metadata: Metadata = { title: MODULE.title, description: `${MODULE.title} — ${MODULE.subtitle}. Une compréhension globale de la pensée de Dieu, de ses desseins et de son plan de rédemption en Jésus-Christ.` };

export default async function ComprendrePage() {
  const all = await listTeaching();
  const one = <C,>(kind: string, key: string) => all.find((e) => e.kind === kind && e.key === key) as (typeof all)[number] & { content: C } | undefined;
  const bible = one<BibleContent>("bible", "bible");
  const testaments = (["AT", "NT"] as const).map((k) => one<TestamentContent>("testament", k));
  const books = new Set(all.filter((e) => e.kind === "livre").map((e) => e.key));
  const groups = new Map(all.filter((e) => e.kind === "groupe").map((e) => [e.key, e]));
  const themes = all.filter((e) => e.kind === "theme") as ((typeof all)[number] & { content: ThemeContent })[];

  return (
    <>
      <section className="bg-gradient-to-br from-msa-deep via-msa-blue to-msa-violet text-white">
        <div className="container-page py-10 sm:py-14">
          <p className="text-sm font-semibold uppercase tracking-wider text-msa-gold">Méthode d&apos;enseignement biblique</p>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{MODULE.title}</h1>
          <p className="mt-2 max-w-2xl text-lg text-white/85">{MODULE.subtitle}</p>
          <blockquote className="mt-6 max-w-2xl border-l-4 border-msa-gold pl-4 font-serif text-lg italic text-white/90">
            « {MODULE.verse.text} » <span className="not-italic text-white/70">— <RefInlineLight text={MODULE.verse.ref} /></span>
          </blockquote>
        </div>
      </section>

      <div className="container-page py-8">
        <section aria-labelledby="niveaux" className="mb-12">
          <h2 id="niveaux" className="section-title">Un zoom progressif, en 7 niveaux</h2>
          <p className="mt-2 max-w-3xl text-slate-600">Avant d&apos;étudier un verset, le lecteur dispose d&apos;une carte mentale lui permettant de situer ce verset dans l&apos;ensemble du projet divin.</p>
          <ol className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
            {LEVELS.map((l, i) => (
              <li key={l.n}>
                <Link href={l.href} className="card group flex h-full flex-col p-4 hover:ring-msa-sky">
                  <span className="text-2xl font-bold" style={{ color: `hsl(${222 - i * 8} 70% ${30 + i * 4}%)` }}>{l.n}</span>
                  <span className="mt-1 font-semibold text-msa-deep">{l.title}</span>
                  <span className="mt-1 text-sm text-slate-500">{l.text}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        {bible && (
          <section id="bible" className="mb-12 scroll-mt-24">
            <p className="text-sm font-bold text-msa-gold">NIVEAU 01</p>
            <h2 className="section-title">{bible.title} — {bible.subtitle}</h2>
            <div className="mt-4 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
              <div className="card p-6">
                <RefText text={bible.summary} className="text-slate-700" />
                {bible.content.conclusion && <p className="mt-4 font-semibold text-msa-deep"><RefInline text={bible.content.conclusion} /></p>}
                {bible.content.refs?.length > 0 && (
                  <p className="mt-4 text-sm text-slate-500">Pour comprendre cette vision : {bible.content.refs.map((r, i) => <span key={r}>{i > 0 && ", "}<RefInline text={r} /></span>)}.</p>
                )}
              </div>
              <div>
                <h3 className="mb-2 font-semibold text-msa-deep">Les axes de lecture de la Bible entière</h3>
                <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
                  {bible.content.axes?.map((a) => (
                    <li key={a.name} className="px-4 py-2.5">
                      {a.development ? (
                        <details>
                          <summary className="cursor-pointer"><span className="font-semibold text-msa-blue">{a.name}</span> — <span className="text-slate-600">{a.message}</span></summary>
                          <RefText text={a.development} className="mt-2 text-sm text-slate-700" />
                        </details>
                      ) : <p><span className="font-semibold text-msa-blue">{a.name}</span> — <span className="text-slate-600">{a.message}</span></p>}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {testaments.some(Boolean) && (
          <section id="testaments" className="mb-12 scroll-mt-24">
            <p className="text-sm font-bold text-msa-gold">NIVEAU 02</p>
            <h2 className="section-title">Les deux Testaments — la promesse et son accomplissement</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {testaments.map((t) => t && (
                <div key={t.key} className="card p-6">
                  <p className="text-sm text-slate-500">{t.content.label}</p>
                  <h3 className="text-xl font-bold text-msa-deep">{t.title} <span className="font-normal text-msa-violet">· {t.subtitle}</span></h3>
                  <RefText text={t.summary} className="mt-2 text-slate-700" />
                  <p className="mt-4 text-sm font-semibold text-slate-500">Principes dominants</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">{t.content.principles?.map((p) => <span key={p} className="chip chip-off">{p}</span>)}</div>
                </div>
              ))}
            </div>
            {bible?.content.testamentsNote && <p className="mt-4 max-w-3xl rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">{bible.content.testamentsNote}</p>}
          </section>
        )}

        <section id="groupes" className="mb-12 scroll-mt-24">
          <p className="text-sm font-bold text-msa-gold">NIVEAUX 03 ET 04</p>
          <h2 className="section-title">Les groupes de livres et les 66 fiches</h2>
          <p id="livres" className="mt-2 max-w-3xl scroll-mt-24 text-slate-600">
            Chaque groupe révèle une dimension particulière de la révélation divine. Chaque livre est étudié selon la même fiche en 14 rubriques ;
            les livres en couleur ont déjà leur fiche, les autres sont en préparation.
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {GROUPS.map((g) => {
              const e = groups.get(g.key);
              const color = GROUP_COLORS[g.key];
              const list = groupBooks(g);
              return (
                <div key={g.key} className="card overflow-hidden">
                  <div className="h-1.5" style={{ background: color }} />
                  <div className="p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <Link href={`/comprendre/groupes/${g.key}`} className="text-lg font-bold hover:underline" style={{ color }}>{g.name}</Link>
                      <span className="text-sm text-slate-400">{list.length} livre{list.length > 1 ? "s" : ""}</span>
                    </div>
                    {e && <p className="text-slate-600">{e.subtitle}</p>}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {list.map((b) => (
                        <Link key={b.osis} href={`/comprendre/livres/${b.slug}`} className="rounded-full px-2.5 py-1 text-xs font-semibold"
                          style={books.has(b.osis) ? { background: color, color: "white" } : { boxShadow: `inset 0 0 0 1px ${color}55`, color }}>
                          {b.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mb-12 grid gap-4 md:grid-cols-3">
          {[
            { n: "05", title: "Les chapitres et passages", text: "Lire chaque chapitre dans son contexte, avec les témoignages et prédications qui s'y rapportent.", href: "/bible", icon: BookOpen, cta: "Ouvrir la Bible" },
            { n: "06", title: "Les versets et les mots", text: "Rechercher, comparer les traductions et approfondir le texte biblique.", href: "/bible/recherche", icon: Compass, cta: "Rechercher" },
            { n: "07", title: "L'application personnelle", text: "Méditer : ce que le texte dit, ce qu'il signifie, ce que nous devons en faire.", href: "/meditation", icon: ScrollText, cta: "Méditer" },
          ].map((l) => (
            <Link key={l.n} href={l.href} className="card flex flex-col p-5 hover:ring-msa-sky">
              <span className="text-sm font-bold text-msa-gold">NIVEAU {l.n}</span>
              <span className="mt-1 flex items-center gap-2 font-bold text-msa-deep"><l.icon className="h-5 w-5 text-msa-sky" /> {l.title}</span>
              <span className="mt-1 flex-1 text-sm text-slate-600">{l.text}</span>
              <span className="mt-3 flex items-center gap-1 text-sm font-semibold text-msa-blue">{l.cta} <ArrowRight className="h-4 w-4" /></span>
            </Link>
          ))}
        </section>

        {themes.length > 0 && (
          <section id="parcours" className="mb-12 scroll-mt-24">
            <h2 className="section-title">Lecture transversale par principes spirituels</h2>
            <p className="mt-2 max-w-3xl text-slate-600">Suivre un principe depuis la Genèse jusqu&apos;à l&apos;Apocalypse, selon la saison que l&apos;on traverse ou les qualités spirituelles que l&apos;on souhaite développer.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {themes.map((t) => (
                <div key={t.key} className="card p-4">
                  <h3 className="font-bold text-msa-deep">{t.title}</h3>
                  {t.summary && <RefText text={t.summary} className="mt-1 text-sm text-slate-600" />}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {t.content.items?.map((it) => {
                      const b = findBook(it);
                      return b ? <Link key={it} href={`/comprendre/livres/${b.slug}`} className="chip chip-off text-xs">{it}</Link> : <span key={it} className="chip bg-slate-100 text-xs text-slate-600">{it}</span>;
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="grid gap-4 md:grid-cols-[1fr_1.2fr]">
          <Link href="/comprendre/charte" className="card flex flex-col p-6 hover:ring-msa-sky">
            <span className="text-lg font-bold text-msa-deep">Notre charte doctrinale et méthodologique</span>
            <span className="mt-1 flex-1 text-slate-600">Les fondements de la foi évangélique, et les quatre distinctions : ce que le texte dit, ce qu&apos;il signifie, ce que nous pouvons en déduire, ce que nous devons en faire.</span>
            <span className="mt-3 flex items-center gap-1 text-sm font-semibold text-msa-blue">Lire la charte <ArrowRight className="h-4 w-4" /></span>
          </Link>
          {bible?.content.foundingText && (
            <div className="rounded-2xl bg-msa-mist p-6">
              <p className="font-semibold text-msa-deep">Le verset fondateur — <RefInline text={MODULE.verse.ref} /></p>
              <RefText text={bible.content.foundingText} className="mt-2 text-slate-700" />
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function RefInlineLight({ text }: { text: string }) {
  return <Link href="/bible/luc/24?hl=45#v45" className="underline decoration-white/40 hover:decoration-white">{text}</Link>;
}
