"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { withUser } from "@/lib/db";
import { slugify } from "@/lib/data";
import { actionSession, dbError, IMAGE_ERROR, on, opt, safeImage, str, type ActionState } from "@/lib/admin/guard";
import { deliverPending } from "@/lib/notify/deliver";

const UUID = z.string().uuid();
const FORMATS = ["papier", "numerique", "audio"];

function https(v: string | null): string | null | false {
  if (!v) return null;
  try { return new URL(v).protocol === "https:" ? v : false; } catch { return false; }
}

export async function saveBookAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("library.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  const title = str(f, "title");
  if (title.length < 2) return { error: "Le titre est obligatoire." };
  const cover = safeImage(f.get("cover"));
  if (cover === false) return { error: IMAGE_ERROR };
  const date = str(f, "publishedOn");
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Date de parution invalide." };
  const pages = str(f, "pages") ? Number(str(f, "pages")) : null;
  if (pages !== null && (!Number.isInteger(pages) || pages < 1 || pages > 5000)) return { error: "Nombre de pages invalide." };
  const buy = https(opt(f, "buyUrl"));
  if (buy === false) return { error: "Le lien d'achat doit commencer par https://" };
  const pdf = str(f, "pdf");
  if (pdf && !/^\/api\/media\/[0-9a-f-]{36}$/.test(pdf)) return { error: "Fichier PDF invalide." };
  const read = pdf || https(opt(f, "link"));
  if (read === false) return { error: "Le lien de lecture doit commencer par https://" };
  const position = Number(str(f, "position") || 0);
  const formats = f.getAll("formats").map(String).filter((x) => FORMATS.includes(x));
  const values = [title, str(f, "subtitle"), str(f, "author") || "Pasteur Jacques Amessan", str(f, "theme"), str(f, "description"), str(f, "excerpt"),
    cover, date || null, pages, opt(f, "isbn"), formats, str(f, "price"), buy, read || null, on(f, "published"), on(f, "featured"),
    Number.isFinite(position) ? Math.trunc(position) : 0];
  try {
    const bid = await withUser(auth.session.userId, async (c) => {
      if (id) {
        const r = await c.query(`update books set title=$1, subtitle=$2, author=$3, theme=$4, description=$5, excerpt=$6, cover_url=$7, published_on=$8,
          pages=$9, isbn=$10, formats=$11, price=$12, buy_url=$13, read_url=$14, published=$15, featured=$16, position=$17, updated_at=now() where id=$18`, [...values, id]);
        if (!r.rowCount) throw new Error("introuvable");
        return id;
      }
      const base = slugify(title).replace(/-+$/, "").slice(0, 90) || "livre";
      const taken = (await c.query("select 1 from books where slug = $1", [base])).rowCount;
      const slug = taken ? `${base}-${Math.random().toString(36).slice(2, 6)}` : base;
      return (await c.query(`insert into books (title, subtitle, author, theme, description, excerpt, cover_url, published_on, pages, isbn, formats, price,
        buy_url, read_url, published, featured, position, slug) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) returning id`,
        [...values, slug])).rows[0].id as string;
    });
    revalidatePath("/bibliotheque", "layout");
    revalidatePath("/");
    after(() => deliverPending().catch(() => {}));
    return id ? { ok: true, message: "Livre enregistré." } : { ok: true, redirect: `/admin/bibliotheque/${bid}?cree=1` };
  } catch (e) {
    return { error: dbError(e) };
  }
}

export async function deleteBookAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("library.manage");
  if ("error" in auth) return auth;
  const id = str(f, "id");
  if (!UUID.safeParse(id).success) return { error: "Livre introuvable." };
  try {
    await withUser(auth.session.userId, (c) => c.query("delete from books where id = $1", [id]));
    revalidatePath("/bibliotheque", "layout");
  } catch (e) {
    return { error: dbError(e) };
  }
  redirect("/admin/bibliotheque?supprime=1");
}
