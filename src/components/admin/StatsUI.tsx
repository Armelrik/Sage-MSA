import Link from "next/link";

export const PERIODS = [7, 30, 90, 365];
export const nf = (n: number | null | undefined) => (n ?? 0).toLocaleString("fr-FR");
export const pickDays = (v?: string) => (PERIODS.includes(Number(v)) ? Number(v) : 30);

export function PeriodNav({ base, days }: { base: string; days: number }) {
  return (
    <nav aria-label="Période" className="flex gap-1 rounded-full bg-white p-1 text-sm ring-1 ring-slate-200">
      {PERIODS.map((p) => (
        <Link key={p} href={`${base}?jours=${p}`} aria-current={p === days ? "page" : undefined}
          className={`rounded-full px-3 py-1 ${p === days ? "bg-msa-blue text-white" : "text-slate-600 hover:bg-msa-mist"}`}>{p === 365 ? "1 an" : `${p} j`}</Link>
      ))}
    </nav>
  );
}

export function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-msa-ink">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

/** Barres horizontales à une seule série : la valeur est écrite à côté de chaque barre. */
export function Bars({ title, rows, empty }: { title: string; rows: { label: string; n: number; href?: string }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section className="card p-5">
      <h3 className="font-semibold text-msa-deep">{title}</h3>
      {rows.length === 0 ? <p className="mt-3 text-sm text-slate-500">{empty}</p> : (
        <ul className="mt-3 space-y-2.5">
          {rows.map((r) => (
            <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 text-sm" title={`${r.label} : ${nf(r.n)}`}>
              <span className="truncate text-slate-700">{r.href ? <Link href={r.href} className="hover:underline">{r.label}</Link> : r.label}</span>
              <span className="tabular-nums text-slate-700">{nf(r.n)}</span>
              <span className="col-span-2 mt-1 block h-2 rounded-full bg-slate-100">
                <span className="block h-2 rounded-full bg-msa-sky" style={{ width: `${Math.max(2, (r.n / max) * 100)}%` }} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

