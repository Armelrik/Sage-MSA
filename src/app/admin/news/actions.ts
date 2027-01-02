"use server";
import { z } from "zod";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { deliverPending } from "@/lib/notify/deliver";
import { getSession } from "@/lib/auth";
import { can, editorialCan } from "@/lib/permissions";
import { hasDatabase, withUser } from "@/lib/db";
import { slugify } from "@/lib/data";

const schema = z.object({
  title: z.string().trim().min(5).max(160),
  subtitle: z.string().trim().max(300).default(""),
  body: z.string().trim().min(20),
  category: z.string(),
  imageUrl: z.string().url().optional().or(z.literal("")),
  intent: z.enum(["brouillon", "programme", "publie"]),
  scheduledFor: z.string().optional(),
  featured: z.string().optional(),
});

export type NewsState = { message?: string; error?: string };

export async function saveNewsAction(_: NewsState, form: FormData): Promise<NewsState> {
  const session = await getSession();
  if (!session || !can(session.roles, "news.write")) return { error: "Réservé à l'équipe éditoriale centrale MSA." };
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  const d = parsed.data;
  const level = session.editorialLevel ?? "redacteur";
  if (d.intent !== "brouillon" && !(can(session.roles, "news.publish") && editorialCan(level, "publish")))
    return { error: "Seul un responsable de publication peut publier ou programmer une actualité." };
  if (!hasDatabase() || session.demo) return { message: `Démonstration : l'article « ${d.title} » serait enregistré (${d.intent}).` };

  try {
    await withUser(session.userId, (c) => c.query(
      `insert into news_articles (slug, title, subtitle, body, image_url, category_id, author_id, status, featured, scheduled_for, published_at)
       values ($1,$2,$3,$4,$5,(select id from news_categories where slug = $6),$7,$8::text::news_status,$9,$10::timestamptz,
               case when $8::text = 'publie' then now() when $8::text = 'programme' then $10::timestamptz end)`,
      [`${slugify(d.title)}-${Date.now().toString(36)}`, d.title, d.subtitle, d.body, d.imageUrl || null, d.category, session.userId,
       d.intent, d.featured === "on", d.scheduledFor || null]));
  } catch {
    return { error: "Enregistrement impossible. Vérifiez les champs et réessayez." };
  }
  revalidatePath("/news");
  revalidatePath("/");
  if (d.intent === "publie") after(() => deliverPending().catch(() => {}));
  return { message: d.intent === "publie" ? "Actualité publiée." : d.intent === "programme" ? "Publication programmée." : "Brouillon enregistré." };
}
