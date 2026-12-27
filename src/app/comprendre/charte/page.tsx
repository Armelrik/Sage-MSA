import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTeaching } from "@/lib/teaching/data";
import { MODULE, type CharterContent } from "@/lib/teaching/structure";
import { RefText } from "@/components/teaching/RefText";
import { PageHero } from "@/components/cards";

export const metadata: Metadata = { title: `Charte doctrinale — ${MODULE.title}` };

export default async function CharterPage() {
  const e = await getTeaching<CharterContent>("charte", "charte");
  if (!e) notFound();
  return (
    <>
      <PageHero title={e.title} subtitle={e.subtitle} />
      <div className="container-page grid gap-8 py-8 lg:grid-cols-2">
        <section>
          <h2 className="section-title">Les fondements</h2>
          <ol className="mt-4 space-y-2">
            {e.content.foundations?.map((f, i) => (
              <li key={i} className="card flex gap-3 p-4"><span className="font-bold text-msa-gold">{i + 1}</span><span className="text-slate-700">{f}</span></li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="section-title">Dans chaque enseignement, quatre distinctions</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {e.content.distinctions?.map((d, i) => (
              <div key={i} className="card p-4">
                <p className="text-sm font-bold text-msa-violet">{i + 1}</p>
                <p className="font-semibold text-msa-deep">{d.title}</p>
                <p className="mt-1 text-sm text-slate-600">{d.text}</p>
              </div>
            ))}
          </div>
          {e.summary && <RefText text={e.summary} className="mt-4 rounded-2xl bg-msa-mist p-5 text-slate-700" />}
          <Link href="/comprendre" className="mt-6 inline-block text-msa-sky hover:underline">← {MODULE.title}</Link>
        </section>
      </div>
    </>
  );
}
