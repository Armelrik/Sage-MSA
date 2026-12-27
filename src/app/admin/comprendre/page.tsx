import Link from "next/link";
import { Plus } from "lucide-react";
import { pageSession } from "@/lib/admin/guard";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { BOOKS } from "@/lib/bible/books";
import { can } from "@/lib/permissions";
import { listTeaching } from "@/lib/teaching/data";
import { BOOK_SECTIONS, GROUPS, KIND_LABELS, MODULE, STATUS_LABELS, groupBooks, type BookContent, type TeachingEntry, type TeachingStatus } from "@/lib/teaching/structure";

export const metadata = { title: `${MODULE.title} — Administration` };

const TONE: Record<TeachingStatus | "vide", string> = {
  publie: "bg-emerald-100 text-emerald-800", a_valider: "bg-amber-100 text-amber-800", brouillon: "bg-slate-100 text-slate-600", vide: "bg-white text-slate-400 ring-1 ring-slate-200",
};

function Row({ href, title, meta, e }: { href: string; title: string; meta?: string; e?: TeachingEntry }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 p-3 hover:bg-msa-mist">
        <span className="min-w-0 flex-1"><span className="font-semibold text-msa-ink">{title}</span>{meta && <span className="block text-xs text-slate-500">{meta}</span>}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs ${TONE[e?.status ?? "vide"]}`}>{e ? STATUS_LABELS[e.status] : "À rédiger"}</span>
      </Link>
    </li>
  );
}

export default async function AdminTeaching() {
  const session = await pageSession("teaching.write", "/admin/comprendre");
  if (!session) return <NotAllowed />;
  const all = await listTeaching(session.userId);
  const get = (kind: string, key: string) => all.find((e) => e.kind === kind && e.key === key);
  const pending = all.filter((e) => e.status === "a_valider");
  const publisher = can(session.roles, "teaching.publish");
  const sections = (e?: TeachingEntry) => e ? BOOK_SECTIONS.filter((s) => (e.content as BookContent).sections?.[s.key]?.trim()).length : 0;

  return (
    <div className="container-page space-y-8 py-8">
      <div>
        <h2 className="font-display text-xl font-bold text-msa-ink">{MODULE.title}</h2>
        <p className="text-sm text-slate-600">
          L&apos;équipe éditoriale rédige et soumet les fiches ; le comité MSA valide la doctrine et publie.
          {publisher ? " Vous pouvez publier." : " Vos fiches sont publiées après validation du comité."}
          {" "}<Link href="/comprendre" className="text-msa-sky hover:underline">Voir le module</Link>
        </p>
      </div>
      {pending.length > 0 && (
        <section className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <h3 className="font-semibold text-amber-900">À valider par le comité ({pending.length})</h3>
          <ul className="mt-2 flex flex-wrap gap-2 text-sm">
            {pending.map((e) => <li key={e.id}><Link className="chip bg-white text-amber-900 ring-1 ring-amber-300" href={`/admin/comprendre/${e.kind}/${e.key}`}>{e.title}</Link></li>)}
          </ul>
        </section>
      )}
      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-2 font-semibold text-msa-deep">Niveaux 1 et 2</h3>
          <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
            <Row href="/admin/comprendre/bible/bible" title={KIND_LABELS.bible} meta="Résumé, axes de lecture, verset fondateur" e={get("bible", "bible")} />
            <Row href="/admin/comprendre/testament/AT" title="Ancien Testament" e={get("testament", "AT")} />
            <Row href="/admin/comprendre/testament/NT" title="Nouveau Testament" e={get("testament", "NT")} />
            <Row href="/admin/comprendre/charte/charte" title="Charte doctrinale et méthodologique" e={get("charte", "charte")} />
          </ul>
          <h3 className="mb-2 mt-6 font-semibold text-msa-deep">Niveau 3 — groupes de livres</h3>
          <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
            {GROUPS.map((g) => <Row key={g.key} href={`/admin/comprendre/groupe/${g.key}`} title={g.name} meta={`${groupBooks(g).length} livres`} e={get("groupe", g.key)} />)}
          </ul>
          <div className="mb-2 mt-6 flex items-center justify-between">
            <h3 className="font-semibold text-msa-deep">Parcours par principes</h3>
            <Link href="/admin/comprendre/theme/nouveau" className="btn btn-ghost px-3 py-1.5"><Plus className="h-4 w-4" /> Nouveau parcours</Link>
          </div>
          <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
            {all.filter((e) => e.kind === "theme").map((e) => <Row key={e.key} href={`/admin/comprendre/theme/${e.key}`} title={e.title} meta={(e.content.items as string[] | undefined)?.join(", ")} e={e} />)}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 font-semibold text-msa-deep">Niveau 4 — fiches des 66 livres</h3>
          <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
            {BOOKS.map((b) => {
              const e = get("livre", b.osis);
              return <Row key={b.osis} href={`/admin/comprendre/livre/${b.osis}`} title={b.name} meta={e ? `${sections(e)}/14 rubriques` : undefined} e={e} />;
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
