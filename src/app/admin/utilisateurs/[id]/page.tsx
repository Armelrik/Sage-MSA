import { notFound } from "next/navigation";
import { pageSession } from "@/lib/admin/guard";
import { getUser } from "@/lib/admin/users";
import { refOptions } from "@/lib/admin/refs";
import { churchesOfUser } from "@/lib/church-space";
import { ROLE_LABELS, ROLE_PERMISSIONS, type Role } from "@/lib/permissions";
import { AdminForm } from "@/components/admin/AdminForm";
import { EditHeader } from "@/components/admin/AdminList";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { saveRolesAction } from "../actions";
import { UserActions } from "../UserActions";

export const metadata = { title: "Compte — Administration" };

const ROLE_HELP: Record<Role, string> = {
  super_admin: "Configuration technique et comptes. Aucun droit éditorial.",
  comite: "Vérifie, valide et publie les témoignages ; voit les justificatifs médicaux.",
  media: "Vidéos, extraits, programmes, églises et intervenants.",
  editorial: "News MSA et BTB Mag.",
  responsable_eglise: "Propose des programmes et des annonces pour les églises cochées ci-dessous ; le comité les valide.",
  contributeur: "Soumettre des témoignages (tous les membres).",
};
const ACTIONS: Record<string, string> = {
  "roles.update": "Rôles modifiés", "account.disable": "Compte suspendu", "account.enable": "Compte réactivé", "password.reset": "Mot de passe réinitialisé",
};

export default async function EditUser({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await pageSession("users.manage", `/admin/utilisateurs/${id}`);
  if (!session) return <NotAllowed />;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [data, refs, managed] = await Promise.all([getUser(session, id), refOptions(session), churchesOfUser(session, id)]);
  if (!data) notFound();
  const { user: u, log } = data;
  const self = u.id === session.userId;
  return (
    <div className="container-page max-w-3xl space-y-6 py-8">
      <div>
        <EditHeader back="/admin/utilisateurs" backLabel="Tous les comptes" title={u.name || u.email} />
        <p className="mt-1 text-sm text-slate-600">{u.email} · inscrit le {new Date(u.createdAt).toLocaleDateString("fr-FR")}{u.church ? ` · ${u.church}` : ""}</p>
        {u.disabledAt && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">Compte suspendu depuis le {new Date(u.disabledAt).toLocaleDateString("fr-FR")}.</p>}
      </div>
      <AdminForm action={saveRolesAction} className="card p-5" submitLabel="Enregistrer les rôles">
        <input type="hidden" name="id" value={u.id} />
        <fieldset className="space-y-3">
          <legend className="mb-2 font-semibold text-msa-deep">Rôles</legend>
          {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
            <label key={r} className="flex items-start gap-3">
              <input type="checkbox" name={`role_${r}`} defaultChecked={u.roles.includes(r)} disabled={r === "contributeur"} className="mt-1" />
              <span><span className="font-medium">{ROLE_LABELS[r]}</span><span className="block text-xs text-slate-500">{ROLE_HELP[r]} ({ROLE_PERMISSIONS[r].length} permissions)</span></span>
            </label>
          ))}
        </fieldset>
        <label className="block max-w-xs">
          <span className="label">Niveau éditorial (si équipe éditoriale)</span>
          <select className="input" name="editorialLevel" defaultValue={u.editorialLevel ?? "redacteur"}>
            <option value="redacteur">Rédacteur — écrit des brouillons</option>
            <option value="editeur">Éditeur — relit et corrige</option>
            <option value="responsable">Responsable de publication — publie</option>
          </select>
        </label>
        <fieldset>
          <legend className="label">Églises confiées (si responsable d&apos;église locale)</legend>
          <div className="mt-1 grid max-h-56 gap-1 overflow-y-auto rounded-xl border border-slate-200 p-3 sm:grid-cols-2">
            {refs.churches.map((c) => (
              <label key={c.value} className="flex items-center gap-2 text-sm"><input type="checkbox" name="church" value={c.value} defaultChecked={managed.includes(c.value)} /> {c.label}</label>
            ))}
          </div>
        </fieldset>
        {self && <p className="text-xs text-slate-500">Vous ne pouvez pas retirer votre propre rôle de super administrateur.</p>}
      </AdminForm>
      <UserActions id={u.id} disabled={!!u.disabledAt} self={self} />
      <section className="card p-5">
        <h3 className="font-semibold text-msa-deep">Historique</h3>
        {log.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucune action enregistrée.</p> : (
          <ul className="mt-2 space-y-1 text-sm">
            {log.map((l, i) => (
              <li key={i}><span className="text-slate-500">{new Date(l.created_at).toLocaleString("fr-FR")}</span> — {ACTIONS[l.action] ?? l.action} par {l.actor}
                {l.action === "roles.update" && l.data?.after && <span className="text-slate-500"> ({(l.data.after as Role[]).map((r) => ROLE_LABELS[r]).join(", ")})</span>}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
