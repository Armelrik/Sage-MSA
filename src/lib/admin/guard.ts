import "server-only";
import { redirect } from "next/navigation";
import { getSession, type Session } from "@/lib/auth";
import { can, type Permission } from "@/lib/permissions";
import { hasDatabase } from "@/lib/db";

export type ActionState = { ok?: boolean; error?: string; message?: string; redirect?: string };

/** Page d'administration : redirige vers la connexion, ou null si le rôle ne le permet pas. */
export async function pageSession(perm: Permission, next: string): Promise<Session | null> {
  const session = await getSession();
  if (!session) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  return can(session.roles, perm) ? session : null;
}

/** Action serveur : session réelle avec la permission, sinon message d'erreur. */
export async function actionSession(perm: Permission): Promise<{ session: Session } | { error: string }> {
  const session = await getSession();
  if (!session || !can(session.roles, perm)) return { error: "Action non autorisée pour votre rôle." };
  if (session.demo || !hasDatabase()) return { error: "Mode démonstration : rien n'est enregistré." };
  return { session };
}

export function dbError(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (/duplicate key/.test(m)) return "Cet identifiant existe déjà.";
  if (/violates foreign key/.test(m)) return "Élément encore utilisé ailleurs : impossible de le supprimer.";
  if (/row-level security|permission denied/.test(m)) return "Action non autorisée pour votre rôle.";
  if (/super administrateur/.test(m)) return m.replace(/^.*?Il doit/, "Il doit");
  return "Enregistrement impossible. Vérifiez les champs et réessayez.";
}

/** Date et heure saisies en GMT (heure d'Abidjan) → ISO. */
export function gmt(value: string | undefined | null): string | null {
  if (!value) return null;
  const d = new Date(/Z|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}${value.length === 16 ? ":00" : ""}Z`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
export const toInput = (iso?: string | null) => (iso ? new Date(iso).toISOString().slice(0, 16) : "");

/**
 * Images affichables par le site : fichiers envoyés dans Neon, images du site
 * ou miniatures YouTube (domaines autorisés par next.config).
 */
export function safeImage(v: FormDataEntryValue | null): string | null | false {
  const s = String(v ?? "").trim();
  if (!s) return null;
  if (/^\/(api\/media|images|brand)\/[\w./-]+$/.test(s)) return s;
  if (/^https:\/\/i\.ytimg\.com\/vi\/[\w-]{11}\/\w+\.jpg$/.test(s)) return s;
  return false;
}
export const IMAGE_ERROR = "Image non acceptée : envoyez le fichier avec le bouton « Envoyer un fichier ».";

export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const opt = (f: FormData, k: string) => str(f, k) || null;
export const on = (f: FormData, k: string) => f.get(k) === "on";

/** Identifiant d'URL unique dans la table (suffixe ajouté en cas de doublon). */
export async function uniqueSlug(c: import("pg").PoolClient, table: "events" | "churches" | "speakers" | "video_clips", base: string) {
  const slug = base.replace(/-+$/, "").slice(0, 90) || "element";
  const taken = (await c.query(`select 1 from ${table} where slug = $1`, [slug])).rowCount;
  return taken ? `${slug}-${Math.random().toString(36).slice(2, 6)}` : slug;
}
