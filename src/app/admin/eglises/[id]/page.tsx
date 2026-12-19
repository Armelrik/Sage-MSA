import { notFound } from "next/navigation";
import type { Row } from "@/lib/admin/network";
import { pageSession } from "@/lib/admin/guard";
import { getRow } from "@/lib/admin/network";
import { AdminForm } from "@/components/admin/AdminForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { EditHeader } from "@/components/admin/AdminList";
import { ImageField } from "@/components/admin/ImageField";
import { Area, Check, Grid, Text } from "@/components/admin/fields";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { deleteChurchAction, saveChurchAction } from "../../programmes/actions";

export const metadata = { title: "Église — Administration" };

export default async function EditChurch({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const { id } = await params;
  const session = await pageSession("events.manage", `/admin/eglises/${id}`);
  if (!session) return <NotAllowed />;
  const isNew = id === "nouveau";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [c, { cree }] = await Promise.all([isNew ? ({} as Row) : getRow(session, "churches", id), searchParams]);
  if (!c) notFound();
  return (
    <div className="container-page max-w-3xl py-8">
      <EditHeader back="/admin/eglises" backLabel="Toutes les églises" title={isNew ? "Nouvelle église" : c.name} created={!!cree} view={isNew ? undefined : `/eglises/${c.slug}`} />
      <AdminForm action={saveChurchAction} className="card mt-6 p-5 sm:p-6"
        extra={!isNew && <DeleteButton action={deleteChurchAction} id={id} confirm="Supprimer cette église ?" />}>
        <input type="hidden" name="id" value={isNew ? "" : id} />
        <Text label="Nom" name="name" defaultValue={c.name} required placeholder="MSA Cocody" />
        <Grid>
          <Text label="Ville" name="city" defaultValue={c.city} required />
          <Text label="Pays" name="country" defaultValue={c.country ?? "Côte d'Ivoire"} required />
        </Grid>
        <Grid>
          <Text label="Pasteur responsable" name="leader" defaultValue={c.leader} />
          <Text label="Contact public" name="contact" defaultValue={c.public_contact} hint="Téléphone ou e-mail affiché sur la fiche." />
        </Grid>
        <Area label="Présentation" name="description" defaultValue={c.description} />
        <ImageField label="Logo ou photo" name="logo" defaultValue={c.logo_url} />
        <Check label="Église siège du réseau" name="isMain" defaultChecked={c.is_main} />
      </AdminForm>
    </div>
  );
}
