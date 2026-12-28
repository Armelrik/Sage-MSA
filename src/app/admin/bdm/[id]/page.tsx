import { notFound } from "next/navigation";
import { pageSession } from "@/lib/admin/guard";
import { withUser } from "@/lib/db";
import type { Row } from "@/lib/admin/network";
import { AdminForm } from "@/components/admin/AdminForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { EditHeader } from "@/components/admin/AdminList";
import { ImageField } from "@/components/admin/ImageField";
import { Area, Grid, Text } from "@/components/admin/fields";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { deleteIssueAction, saveIssueAction } from "../actions";
import { PdfField } from "../PdfField";

export const metadata = { title: "Édition BTB Mag — Administration" };

export default async function EditIssue({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const { id } = await params;
  const session = await pageSession("magazine.manage", `/admin/bdm/${id}`);
  if (!session) return <NotAllowed />;
  const isNew = id === "nouveau";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [m, { cree }] = await Promise.all([
    isNew ? ({} as Row) : withUser(session.userId, async (c) => (await c.query("select * from magazine_publications where id = $1", [id])).rows[0] as Row | undefined),
    searchParams]);
  if (!m) notFound();
  return (
    <div className="container-page max-w-3xl py-8">
      <EditHeader back="/admin/bdm" backLabel="Toutes les éditions" title={isNew ? "Nouvelle édition" : m.title} created={!!cree} view={isNew ? undefined : "/bdm"} />
      <AdminForm action={saveIssueAction} className="card mt-6 p-5 sm:p-6"
        extra={!isNew && <DeleteButton action={deleteIssueAction} id={id} confirm="Supprimer cette édition du site ?" />}>
        <input type="hidden" name="id" value={isNew ? "" : id} />
        <Text label="Titre" name="title" defaultValue={m.title} required />
        <Grid>
          <Text label="Numéro" name="issueLabel" defaultValue={m.issue_label} required placeholder="N° 12" />
          <Text label="Date de parution" name="publishedOn" type="date" required
            defaultValue={m.published_on ? new Date(m.published_on).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)} />
        </Grid>
        <Area label="Sommaire / présentation" name="description" defaultValue={m.description} />
        <ImageField label="Couverture" name="cover" defaultValue={m.cover_url} />
        <PdfField value={m.external_url ?? ""} />
      </AdminForm>
    </div>
  );
}
