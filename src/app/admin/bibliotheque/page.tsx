import { pageSession } from "@/lib/admin/guard";
import { withUser } from "@/lib/db";
import { AdminList } from "@/components/admin/AdminList";
import { NotAllowed } from "@/components/admin/NotAllowed";

export const metadata = { title: "Bibliothèque Sophos — Administration" };

export default async function AdminLibrary({ searchParams }: { searchParams: Promise<{ supprime?: string }> }) {
  const session = await pageSession("library.manage", "/admin/bibliotheque");
  if (!session) return <NotAllowed />;
  const [{ supprime }, rows] = await Promise.all([searchParams,
    withUser(session.userId, async (c) => (await c.query("select * from books order by featured desc, position, published_on desc nulls last, title")).rows)]);
  return (
    <AdminList title="Bibliothèque Sophos" base="/admin/bibliotheque" addLabel="Nouveau livre" deleted={!!supprime}
      intro="Les livres du Pasteur Jacques Amessan. Un livre publié apparaît sur le site et dans l'application, et est annoncé aux abonnés."
      items={rows.map((b) => ({
        id: b.id, title: b.title, image: b.cover_url,
        meta: [b.author, b.theme].filter(Boolean).join(" · "),
        badges: [b.published ? { label: "Publié", tone: "ok" as const } : { label: "Brouillon", tone: "off" as const }, ...(b.featured ? [{ label: "À la une", tone: "gold" as const }] : [])],
      }))} />
  );
}
