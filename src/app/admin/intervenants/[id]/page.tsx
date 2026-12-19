import { notFound } from "next/navigation";
import type { Row } from "@/lib/admin/network";
import { pageSession } from "@/lib/admin/guard";
import { getRow } from "@/lib/admin/network";
import { AdminForm } from "@/components/admin/AdminForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { EditHeader } from "@/components/admin/AdminList";
import { ImageField } from "@/components/admin/ImageField";
import { Area, Grid, Text } from "@/components/admin/fields";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { deleteSpeakerAction, saveSpeakerAction } from "../../programmes/actions";

export const metadata = { title: "Intervenant — Administration" };

export default async function EditSpeaker({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const { id } = await params;
  const session = await pageSession("events.manage", `/admin/intervenants/${id}`);
  if (!session) return <NotAllowed />;
  const isNew = id === "nouveau";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [s, { cree }] = await Promise.all([isNew ? ({} as Row) : getRow(session, "speakers", id), searchParams]);
  if (!s) notFound();
  return (
    <div className="container-page max-w-3xl py-8">
      <EditHeader back="/admin/intervenants" backLabel="Tous les intervenants" title={isNew ? "Nouvel intervenant" : s.name} created={!!cree} view={isNew ? undefined : `/intervenants/${s.slug}`} />
      <AdminForm action={saveSpeakerAction} className="card mt-6 p-5 sm:p-6"
        extra={!isNew && <DeleteButton action={deleteSpeakerAction} id={id} confirm="Supprimer cet intervenant ? Il sera retiré des programmes et vidéos." />}>
        <input type="hidden" name="id" value={isNew ? "" : id} />
        <Text label="Nom" name="name" defaultValue={s.name} required placeholder="Pasteur …" />
        <Grid>
          <Text label="Fonction" name="role" defaultValue={s.role} placeholder="Pasteur principal" />
          <Text label="Ministère" name="ministry" defaultValue={s.ministry} />
        </Grid>
        <Grid>
          <Text label="Organisation (facultatif)" name="organization" defaultValue={s.organization} />
          <Text label="Pays (facultatif)" name="country" defaultValue={s.country} />
        </Grid>
        <Area label="Biographie" name="bio" defaultValue={s.bio} rows={5} />
        <ImageField label="Photo" name="photo" defaultValue={s.photo_url} />
      </AdminForm>
    </div>
  );
}
