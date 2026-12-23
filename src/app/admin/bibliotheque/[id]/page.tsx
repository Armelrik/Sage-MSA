import { notFound } from "next/navigation";
import { pageSession } from "@/lib/admin/guard";
import { withUser } from "@/lib/db";
import type { Row } from "@/lib/admin/network";
import { AdminForm } from "@/components/admin/AdminForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { EditHeader } from "@/components/admin/AdminList";
import { ImageField } from "@/components/admin/ImageField";
import { Area, Check, Grid, Text } from "@/components/admin/fields";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { BOOK_FORMAT_LABELS } from "@/lib/labels";
import { PdfField } from "../../bdm/PdfField";
import { deleteBookAction, saveBookAction } from "../actions";

export const metadata = { title: "Livre Sophos — Administration" };

export default async function EditBook({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const { id } = await params;
  const session = await pageSession("library.manage", `/admin/bibliotheque/${id}`);
  if (!session) return <NotAllowed />;
  const isNew = id === "nouveau";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [b, { cree }] = await Promise.all([
    isNew ? ({ author: "Pasteur Jacques Amessan", formats: ["papier"] } as Row) : withUser(session.userId, async (c) => (await c.query("select * from books where id = $1", [id])).rows[0] as Row | undefined),
    searchParams]);
  if (!b) notFound();
  const formats = (b.formats as string[] | undefined) ?? [];
  return (
    <div className="container-page max-w-3xl py-8">
      <EditHeader back="/admin/bibliotheque" backLabel="Tous les livres" title={isNew ? "Nouveau livre" : b.title} created={!!cree}
        view={!isNew && b.published ? `/bibliotheque/${b.slug}` : undefined} />
      <AdminForm action={saveBookAction} className="card mt-6 p-5 sm:p-6"
        extra={!isNew && <DeleteButton action={deleteBookAction} id={id} confirm="Supprimer ce livre de la bibliothèque ?" />}>
        <input type="hidden" name="id" value={isNew ? "" : id} />
        <Text label="Titre" name="title" defaultValue={b.title} required />
        <Text label="Sous-titre" name="subtitle" defaultValue={b.subtitle} />
        <Grid>
          <Text label="Auteur" name="author" defaultValue={b.author} />
          <Text label="Thème" name="theme" defaultValue={b.theme} placeholder="Prière, Sagesse, Vie chrétienne…" hint="Sert de filtre dans la bibliothèque." />
        </Grid>
        <Area label="Présentation" name="description" defaultValue={b.description} rows={6} />
        <Area label="Extrait (facultatif)" name="excerpt" defaultValue={b.excerpt} rows={4} hint="Quelques lignes du livre, affichées sur sa fiche." />
        <ImageField label="Couverture" name="cover" defaultValue={b.cover_url} />
        <Grid cols={3}>
          <Text label="Date de parution" name="publishedOn" type="date" defaultValue={b.published_on ? new Date(b.published_on).toISOString().slice(0, 10) : ""} />
          <Text label="Pages" name="pages" type="number" defaultValue={b.pages} />
          <Text label="ISBN" name="isbn" defaultValue={b.isbn} />
        </Grid>
        <fieldset>
          <legend className="label">Formats disponibles</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            {Object.entries(BOOK_FORMAT_LABELS).map(([k, l]) => (
              <label key={k} className="flex items-center gap-2"><input type="checkbox" name="formats" value={k} defaultChecked={formats.includes(k)} /> {l}</label>
            ))}
          </div>
        </fieldset>
        <Grid>
          <Text label="Prix" name="price" defaultValue={b.price} placeholder="5 000 FCFA" />
          <Text label="Lien pour se procurer le livre" name="buyUrl" defaultValue={b.buy_url} placeholder="https://…" />
        </Grid>
        <PdfField value={b.read_url ?? ""} label="Lecture en ligne (facultatif)" placeholder="… ou lien vers une lecture en ligne ou un extrait (https://)" />
        <Grid>
          <Text label="Ordre d'affichage" name="position" type="number" defaultValue={b.position ?? 0} hint="Les plus petits nombres en premier." />
        </Grid>
        <Check label="Publié (visible sur le site et l'application, annoncé aux abonnés)" name="published" defaultChecked={b.published} />
        <Check label="À la une" name="featured" defaultChecked={b.featured} />
      </AdminForm>
    </div>
  );
}
