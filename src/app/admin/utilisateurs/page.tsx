import Link from "next/link";
import { Search } from "lucide-react";
import { pageSession } from "@/lib/admin/guard";
import { searchUsers } from "@/lib/admin/users";
import { ROLE_LABELS, type Role } from "@/lib/permissions";
import { NotAllowed } from "@/components/admin/NotAllowed";

export const metadata = { title: "Comptes — Administration" };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
  const session = await pageSession("users.manage", "/admin/utilisateurs");
  if (!session) return <NotAllowed />;
  const { q = "", role = "" } = await searchParams;
  const { users, total } = await searchUsers(session, q.slice(0, 80), role in ROLE_LABELS ? role : "");
  return (
    <div className="container-page space-y-5 py-8">
      <div>
        <h2 className="font-display text-xl font-bold text-msa-ink">Comptes et rôles</h2>
        <p className="text-sm text-slate-600">{total} compte{total > 1 ? "s" : ""}. Les comptes avec un rôle d&apos;équipe apparaissent en premier.</p>
      </div>
      <form className="flex flex-wrap gap-2" role="search">
        <input className="input max-w-xs" name="q" defaultValue={q} placeholder="Nom ou e-mail" aria-label="Rechercher un compte" />
        <select className="input max-w-[220px]" name="role" defaultValue={role} aria-label="Filtrer par rôle">
          <option value="">Tous les rôles</option>
          {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn btn-ghost"><Search className="h-4 w-4" /> Rechercher</button>
      </form>
      <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {users.map((u) => (
          <li key={u.id}>
            <Link href={`/admin/utilisateurs/${u.id}`} className="flex flex-wrap items-center gap-3 p-3 hover:bg-msa-mist">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-msa-ink">{u.name || "—"} {u.id === session.userId && <span className="text-xs font-normal text-slate-500">(vous)</span>}</p>
                <p className="truncate text-xs text-slate-500">{u.email}{u.church ? ` · ${u.church}` : ""}</p>
              </div>
              <div className="flex flex-wrap justify-end gap-1 text-xs">
                {u.disabledAt && <span className="rounded-full bg-red-100 px-2 py-0.5 text-red-800">Suspendu</span>}
                {u.roles.filter((r) => r !== "contributeur").map((r: Role) => <span key={r} className="rounded-full bg-msa-mist px-2 py-0.5 text-msa-blue">{ROLE_LABELS[r]}</span>)}
              </div>
            </Link>
          </li>
        ))}
        {!users.length && <li className="p-6 text-center text-sm text-slate-500">Aucun compte trouvé.</li>}
      </ul>
    </div>
  );
}
