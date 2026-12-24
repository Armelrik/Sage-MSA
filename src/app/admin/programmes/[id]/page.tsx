import { notFound } from "next/navigation";
import type { Row } from "@/lib/admin/network";
import { pageSession, toInput } from "@/lib/admin/guard";
import { getEventForEdit } from "@/lib/admin/network";
import { refOptions } from "@/lib/admin/refs";
import { EVENT_STATUS_LABELS, EVENT_TYPE_LABELS, toOptions } from "@/lib/labels";
import { AdminForm } from "@/components/admin/AdminForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { EditHeader } from "@/components/admin/AdminList";
import { ImageField } from "@/components/admin/ImageField";
import { Area, Check, Grid, Select, Text } from "@/components/admin/fields";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { deleteEventAction, saveEventAction } from "../actions";
import { Registrants } from "./Registrants";

export const metadata = { title: "Programme — Administration" };

export default async function EditEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const { id } = await params;
  const session = await pageSession("events.manage", `/admin/programmes/${id}`);
  if (!session) return <NotAllowed />;
  const isNew = id === "nouveau";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [e, refs, { cree }] = await Promise.all([isNew ? ({} as Row) : getEventForEdit(session, id), refOptions(session), searchParams]);
  if (!e) notFound();
  const speakerIds: string[] = e.speaker_ids ?? [];
  return (
    <div className="container-page max-w-3xl py-8">
      <EditHeader back="/admin/programmes" backLabel="Tous les programmes" title={isNew ? "Nouveau programme" : e.name} created={!!cree} view={isNew ? undefined : `/programmes/${e.slug}`} />
      <AdminForm action={saveEventAction} className="card mt-6 p-5 sm:p-6"
        extra={!isNew && <DeleteButton action={deleteEventAction} id={id} confirm="Supprimer ce programme ? Les vidéos liées restent en ligne, sans programme." />}>
        <input type="hidden" name="id" value={isNew ? "" : id} />
        <Text label="Nom du programme" name="name" defaultValue={e.name} required />
        <Grid>
          <Text label="Série (facultatif)" name="series" defaultValue={e.series} placeholder="Soirée de Vérités Profondes" />
          <Text label="Thème (facultatif)" name="theme" defaultValue={e.theme} />
        </Grid>
        <Grid>
          <Select label="Type" name="type" defaultValue={e.type ?? "culte"} options={toOptions(EVENT_TYPE_LABELS)} />
          <Select label="Statut" name="status" defaultValue={e.status ?? "annonce"} options={toOptions(EVENT_STATUS_LABELS)} />
        </Grid>
        <Grid>
          <Text label="Début (heure d'Abidjan)" name="startsAt" type="datetime-local" defaultValue={toInput(e.starts_at)} required />
          <Text label="Fin (facultatif)" name="endsAt" type="datetime-local" defaultValue={toInput(e.ends_at)} />
        </Grid>
        <Grid cols={3}>
          <Text label="Ville" name="city" defaultValue={e.city ?? "Abidjan"} required />
          <Text label="Pays" name="country" defaultValue={e.country ?? "Côte d'Ivoire"} required />
          <Text label="Lieu" name="venue" defaultValue={e.venue} placeholder="Temple MSA Cocody" />
        </Grid>
        <Grid>
          <Select label="Église organisatrice" name="churchId" defaultValue={e.church_id} options={refs.churches} empty="— Programme extérieur —" />
          <Text label="Organisateur extérieur (facultatif)" name="externalOrganizer" defaultValue={e.external_organizer} />
        </Grid>
        <Area label="Description" name="description" defaultValue={e.description} rows={4} />
        <ImageField label="Affiche" name="poster" defaultValue={e.poster_url} />
        <fieldset>
          <legend className="label">Intervenants</legend>
          <div className="grid max-h-48 gap-1 overflow-y-auto rounded-xl border border-slate-200 p-3 text-sm sm:grid-cols-2">
            {refs.speakers.map((s) => (
              <label key={s.value} className="flex items-center gap-2"><input type="checkbox" name="speakers" value={s.value} defaultChecked={speakerIds.includes(s.value)} /> {s.label}</label>
            ))}
          </div>
        </fieldset>
        <Check label="Mettre à la une sur la page d'accueil (remplace le programme actuel)" name="featured" defaultChecked={e.featured} />
        <fieldset className="rounded-xl border border-slate-200 p-4">
          <legend className="label px-1">Inscriptions (« Je participe »)</legend>
          <Check label="Ouvrir les inscriptions : les membres réservent leur place et reçoivent un rappel la veille et le jour même" name="registrationOpen" defaultChecked={e.registration_open} />
          <Grid>
            <Text label="Capacité totale (vide = illimitée)" name="capacity" type="number" defaultValue={e.capacity ?? ""} placeholder="ex. 500" />
            <Text label="Places max. par inscription" name="maxSeats" type="number" defaultValue={e.max_seats ?? 5} />
          </Grid>
        </fieldset>
      </AdminForm>
      {!isNew && <Registrants session={session} eventId={id} />}
    </div>
  );
}
