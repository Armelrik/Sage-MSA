import { pageSession } from "@/lib/admin/guard";
import { withUser } from "@/lib/db";
import { AdminList } from "@/components/admin/AdminList";
import { NotAllowed } from "@/components/admin/NotAllowed";

export const metadata = { title: "BDM Magazine — Administration" };

export default async function AdminMagazine({ searchParams }: { searchParams: Promise<{ supprime?: string }> }) {
  const session = await pageSession("magazine.manage", "/admin/bdm");
  if (!session) return <NotAllowed />;
  const [{ supprime }, rows] = await Promise.all([searchParams,
    withUser(session.userId, async (c) => (await c.query("select * from magazine_publications order by published_on desc")).rows)]);
  return (
    <AdminList title="BDM Magazine" base="/admin/bdm" addLabel="Nouvelle édition" deleted={!!supprime}
      intro="Chaque nouvelle édition est annoncée aux abonnés (notification et e-mail)."
      items={rows.map((m) => ({
        id: m.id, title: `${m.issue_label} — ${m.title}`, image: m.cover_url,
        meta: `${new Date(m.published_on).toLocaleDateString("fr-FR", { timeZone: "UTC", dateStyle: "long" })} · ${String(m.external_url).startsWith("/api/media/") ? "PDF hébergé" : "Lien externe"}`,
      }))} />
  );
}
