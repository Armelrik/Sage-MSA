"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { withUser } from "@/lib/db";
import { actionSession, dbError, IMAGE_ERROR, safeImage, str, type ActionState } from "@/lib/admin/guard";
import { deliverPending } from "@/lib/notify/deliver";

const UUID = z.string().uuid();

export async function saveIssueAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("magazine.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  const title = str(f, "title"), label = str(f, "issueLabel"), date = str(f, "publishedOn");
  if (title.length < 3 || !label) return { error: "Titre et numéro sont obligatoires." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Date de parution invalide." };
  const cover = safeImage(f.get("cover"));
  if (cover === false) return { error: IMAGE_ERROR };
  const pdf = str(f, "pdf");
  const link = pdf || str(f, "link");
  if (pdf && !/^\/api\/media\/[0-9a-f-]{36}$/.test(pdf)) return { error: "Fichier PDF invalide." };
  if (!pdf) {
    try { if (new URL(link).protocol !== "https:") throw 0; } catch { return { error: "Envoyez le PDF ou indiquez un lien https:// vers l'édition." }; }
  }
  const values = [title, label, date, str(f, "description"), cover, link];
  try {
    const iid = await withUser(auth.session.userId, async (c) => {
      if (id) {
        const r = await c.query("update magazine_publications set title=$1, issue_label=$2, published_on=$3, description=$4, cover_url=$5, external_url=$6, updated_at=now() where id=$7", [...values, id]);
        if (!r.rowCount) throw new Error("introuvable");
        return id;
      }
      return (await c.query("insert into magazine_publications (title, issue_label, published_on, description, cover_url, external_url) values ($1,$2,$3,$4,$5,$6) returning id", values)).rows[0].id as string;
    });
    revalidatePath("/bdm");
    revalidatePath("/");
    if (!id) after(() => deliverPending().catch(() => {}));
    return id ? { ok: true, message: "Édition enregistrée." } : { ok: true, redirect: `/admin/bdm/${iid}?cree=1` };
  } catch (e) {
    return { error: dbError(e) };
  }
}

export async function deleteIssueAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("magazine.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  if (!UUID.safeParse(id).success) return { error: "Édition introuvable." };
  try {
    await withUser(auth.session.userId, (c) => c.query("delete from magazine_publications where id = $1", [id]));
    revalidatePath("/bdm");
  } catch (e) {
    return { error: dbError(e) };
  }
  redirect("/admin/bdm?supprime=1");
}
