import { notFound } from "next/navigation";
import { pageSession, toInput } from "@/lib/admin/guard";
import { churchSubmissions, managedChurches } from "@/lib/church-space";
import { EVENT_TYPE_LABELS, toOptions } from "@/lib/labels";
import { AdminForm } from "@/components/admin/AdminForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { EditHeader } from "@/components/admin/AdminList";
import { Area, Grid, Select, Text } from "@/components/admin/fields";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { saveSubmissionAction, withdrawSubmissionAction } from "../actions";

export const metadata = { title: "Proposition — Mon église" };
export const dynamic = "force-dynamic";

export default async function EditSubmission({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string }> }) {
  const [{ id }, { type }] = await Promise.all([params, searchParams]);
  const session = await pageSession("church.submit", `/admin/mon-eglise/${id}`);
  if (!session) return <NotAllowed />;
  const isNew = id === "nouveau";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [churches, subs] = await Promise.all([managedChurches(session), isNew ? [] : churchSubmissions(session)]);
  const s = isNew ? null : subs.find((x) => x.id === id);
  if (!isNew && (!s || s.status !== "soumis")) notFound();
  const kind = s?.kind ?? (type === "annonce" ? "annonce" : "programme");
  if (churches.length === 0) notFound();
  const churchOpts = churches.map((c) => ({ value: c.id, label: c.city ? `${c.name} — ${c.city}` : c.name }));
  return (
    <div className="container-page max-w-3xl py-8">
      <EditHeader back="/admin/mon-eglise" backLabel="Mon église" title={s ? s.title : kind === "programme" ? "Proposer un programme" : "Proposer une annonce"} />
      <p className="mt-1 text-sm text-slate-500">Le comité MSA relit votre proposition avant publication. Vous pouvez la modifier ou la retirer tant qu&apos;elle est en attente.</p>
      <AdminForm action={saveSubmissionAction} className="card mt-6 p-5 sm:p-6" submitLabel={s ? "Enregistrer" : "Envoyer au comité"}
        extra={s && <DeleteButton action={withdrawSubmissionAction} id={s.id} confirm="Retirer cette proposition ? Le comité ne la verra plus." label="Retirer la proposition" />}>
        <input type="hidden" name="id" value={s?.id ?? ""} />
        <input type="hidden" name="kind" value={kind} />
        {churchOpts.length > 1 || !s ? <Select label="Église" name="churchId" defaultValue={s?.churchId ?? churchOpts[0].value} options={churchOpts} />
          : <input type="hidden" name="churchId" value={s.churchId} />}
        {kind === "programme" ? (
          <>
            <Text label="Nom du programme" name="title" defaultValue={s?.title} required placeholder="Culte d'action de grâce" />
            <Grid>
              <Select label="Type" name="eventType" defaultValue={s?.eventType ?? "culte"} options={toOptions(EVENT_TYPE_LABELS)} />
              <Text label="Lieu" name="venue" defaultValue={s?.venue} placeholder="Salle principale" />
            </Grid>
            <Grid>
              <Text label="Début (heure d'Abidjan)" name="startsAt" type="datetime-local" defaultValue={toInput(s?.startsAt)} required />
              <Text label="Fin (facultatif)" name="endsAt" type="datetime-local" defaultValue={toInput(s?.endsAt)} />
            </Grid>
            <Text label="Ville (si différente de celle de l'église)" name="city" defaultValue={s?.city} />
            <Area label="Description" name="body" defaultValue={s?.body} rows={6} hint="Thème, orateurs, programme de la soirée, informations pratiques." />
          </>
        ) : (
          <>
            <Text label="Titre de l'annonce" name="title" defaultValue={s?.title} required />
            <Text label="Sous-titre (facultatif)" name="subtitle" defaultValue={s?.subtitle} />
            <Area label="Texte de l'annonce" name="body" defaultValue={s?.body} rows={10} required hint="30 caractères au moins. Publiée dans les News MSA au nom de votre église." />
          </>
        )}
      </AdminForm>
    </div>
  );
}
