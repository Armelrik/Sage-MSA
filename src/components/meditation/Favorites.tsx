"use client";
import Link from "next/link";
import { usePersonal } from "@/lib/personal";
import { parseRef, refHref } from "@/lib/bible/refs";

export function Favorites() {
  const { store, ready } = usePersonal();
  if (!ready) return null;
  const Section = ({ title, empty, children }: { title: string; empty: boolean; children: React.ReactNode }) => (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold text-msa-deep">{title}</h2>
      {empty ? <p className="text-sm text-slate-500">Rien pour l&apos;instant.</p> : children}
    </section>
  );
  const link = (ref: string) => { const r = parseRef(ref.split("-")[0]); return r ? refHref(r) : "/bible"; };
  return (
    <>
      <Section title="Mes versets favoris" empty={!store.favorites.length}>
        <ul className="space-y-3">{store.favorites.map((f) => <li key={f.key} className="card p-4"><Link href={link(f.ref)} className="font-semibold text-msa-sky">{f.ref}</Link><p className="scripture mt-1">{f.text}</p></li>)}</ul>
      </Section>
      <Section title="Mes notes" empty={!store.notes.length}>
        <ul className="space-y-3">{store.notes.map((n) => <li key={n.key} className="card p-4"><Link href={link(n.ref)} className="font-semibold text-msa-sky">{n.ref}</Link><p className="mt-1 whitespace-pre-wrap text-sm">{n.body}</p></li>)}</ul>
      </Section>
      <Section title="Mes méditations favorites" empty={!store.meditations.some((m) => m.favorite)}>
        <ul className="space-y-2">{store.meditations.filter((m) => m.favorite).map((m) => <li key={m.id}><Link href="/meditation/journal" className="text-msa-sky underline">{m.title}</Link> <span className="text-sm text-slate-500">· {m.date}</span></li>)}</ul>
      </Section>
      <Section title="Mes mémorisations" empty={!store.memoItems.length}>
        <div className="flex flex-wrap gap-2">{store.memoItems.map((m) => <Link key={m.id} href="/meditation/memorisation" className="chip chip-off">{m.ref}</Link>)}</div>
      </Section>
      <Section title="Passages récemment consultés" empty={!store.history.length}>
        <div className="flex flex-wrap gap-2">{store.history.slice(0, 12).map((h) => <Link key={h.href} href={h.href} className="chip chip-off">{h.label}</Link>)}</div>
      </Section>
    </>
  );
}
