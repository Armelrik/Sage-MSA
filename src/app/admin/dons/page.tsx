import { pageSession } from "@/lib/admin/guard";
import { getDonationSettings } from "@/lib/community";
import { AdminForm } from "@/components/admin/AdminForm";
import { EditHeader } from "@/components/admin/AdminList";
import { Area, Text } from "@/components/admin/fields";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { saveDonationsAction } from "./actions";

export const metadata = { title: "Dons — Administration" };

export default async function DonationsAdmin() {
  const session = await pageSession("platform.configure", "/admin/dons");
  if (!session) return <NotAllowed />;
  const d = await getDonationSettings();
  return (
    <div className="container-page max-w-3xl py-8">
      <EditHeader back="/admin" backLabel="Tableau de bord" title="Dons et offrandes" view="/dons" />
      <p className="mt-2 text-sm text-slate-600">
        Le site et l&apos;application ne collectent aucun paiement : le bouton « Faire un don » ouvre la plateforme de dons de la MSA dans le navigateur
        (exigence de l&apos;App Store pour les dons).
      </p>
      <AdminForm action={saveDonationsAction} className="card mt-6 p-5 sm:p-6">
        <Text label="Lien de la plateforme de dons" name="url" type="url" defaultValue={d.url ?? ""} placeholder="https://…" hint="Laissez vide tant que la plateforme n'est pas prête : la page indiquera « bientôt disponible »." />
        <Text label="Titre" name="title" defaultValue={d.title} required />
        <Area label="Message" name="message" defaultValue={d.message} rows={3} />
        <Area label="Autres moyens de donner (facultatif, une ligne par moyen)" name="details" defaultValue={d.details} rows={6}
          hint="Exemple : « Wave & Orange Money : +225 … ». Affiché sous le bouton, tel quel." />
      </AdminForm>
    </div>
  );
}
