import Link from "next/link";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";

export type ListItem = { id: string; title: string; meta: ReactNode; image?: string | null; badges?: { label: string; tone?: "ok" | "warn" | "off" | "gold" }[] };

const TONES = { ok: "bg-emerald-100 text-emerald-800", warn: "bg-amber-100 text-amber-800", off: "bg-slate-100 text-slate-600", gold: "bg-msa-gold/20 text-msa-ink" };

/** Liste d'administration : titre, bouton d'ajout, lignes cliquables. */
export function AdminList({ title, intro, base, addLabel, items, deleted, round }: {
  title: string; intro?: string; base: string; addLabel: string; items: ListItem[]; deleted?: boolean; round?: boolean;
}) {
  return (
    <div className="container-page space-y-5 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-msa-ink">{title}</h2>
          <p className="text-sm text-slate-600">{intro ?? `${items.length} élément${items.length > 1 ? "s" : ""}.`}</p>
        </div>
        <Link href={`${base}/nouveau`} className="btn btn-primary"><Plus className="h-4 w-4" /> {addLabel}</Link>
      </div>
      {deleted && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Élément supprimé.</p>}
      {items.length === 0 ? <p className="card p-6 text-center text-sm text-slate-500">Rien pour l&apos;instant.</p> : (
        <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
          {items.map((i) => (
            <li key={i.id}>
              <Link href={`${base}/${i.id}`} className="flex items-center gap-4 p-3 hover:bg-msa-mist">
                {i.image !== undefined && (i.image
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={i.image} alt="" className={`h-14 shrink-0 object-cover ${round ? "w-14 rounded-full" : "w-20 rounded-lg"}`} />
                  : <span className={`h-14 shrink-0 bg-msa-mist ${round ? "w-14 rounded-full" : "w-20 rounded-lg"}`} />)}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-msa-ink">{i.title}</p>
                  <p className="text-xs text-slate-500">{i.meta}</p>
                </div>
                {i.badges && (
                  <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
                    {i.badges.map((b) => <span key={b.label} className={`rounded-full px-2 py-0.5 ${TONES[b.tone ?? "off"]}`}>{b.label}</span>)}
                  </div>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** En-tête d'une fiche d'édition. */
export function EditHeader({ back, backLabel, title, created, view }: { back: string; backLabel: string; title: string; created?: boolean; view?: string }) {
  return (
    <>
      <Link href={back} className="text-sm text-msa-sky">← {backLabel}</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold text-msa-ink">{title}</h2>
        {view && <Link href={view} className="text-sm text-msa-sky">Voir sur le site →</Link>}
      </div>
      {created && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Créé avec succès.</p>}
    </>
  );
}
