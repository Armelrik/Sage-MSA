import type { Session } from "@/lib/auth";
import { listRegistrants } from "@/lib/community";
import { formatDate } from "@/lib/format";
import { Download, Users } from "lucide-react";

/** Liste des inscrits d'un programme, avec export CSV. */
export async function Registrants({ session, eventId }: { session: Session; eventId: string }) {
  const rows = await listRegistrants(session, eventId);
  const seats = rows.reduce((n, r) => n + r.seats, 0);
  return (
    <section className="card mt-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-msa-deep"><Users className="h-5 w-5" /> Inscrits : {rows.length} ({seats} place{seats > 1 ? "s" : ""})</h2>
        {rows.length > 0 && <a className="btn btn-ghost" href={`/admin/programmes/${eventId}/inscrits`} download><Download className="h-4 w-4" /> Exporter (CSV)</a>}
      </div>
      {rows.length === 0 ? <p className="mt-3 text-sm text-slate-500">Aucune inscription pour l&apos;instant.</p> : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500"><tr><th className="py-2 font-normal">Nom</th><th className="font-normal">E-mail</th><th className="font-normal">Téléphone</th><th className="font-normal">Places</th><th className="font-normal">Inscrit le</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.email} className="border-t border-slate-100">
                <td className="py-2 pr-3 font-medium">{r.name}</td><td className="pr-3">{r.email}</td><td className="pr-3">{r.phone ?? "—"}</td><td className="pr-3">{r.seats}</td>
                <td>{formatDate(r.createdAt, { day: "numeric", month: "short" })}</td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
