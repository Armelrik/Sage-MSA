import { pageSession } from "@/lib/admin/guard";
import { listChurches } from "@/lib/admin/network";
import { AdminList } from "@/components/admin/AdminList";
import { NotAllowed } from "@/components/admin/NotAllowed";

export const metadata = { title: "Églises — Administration" };

export default async function AdminChurches({ searchParams }: { searchParams: Promise<{ supprime?: string }> }) {
  const session = await pageSession("events.manage", "/admin/eglises");
  if (!session) return <NotAllowed />;
  const [{ supprime }, rows] = await Promise.all([searchParams, listChurches(session)]);
  return (
    <AdminList title="Églises du réseau" base="/admin/eglises" addLabel="Nouvelle église" deleted={!!supprime} round
      items={rows.map((c) => ({
        id: c.id, title: c.name, image: c.logo_url,
        meta: `${c.city}, ${c.country}${c.leader ? ` · ${c.leader}` : ""} · ${c.events} programme(s) · ${c.testimonies} témoignage(s)`,
        badges: c.is_main ? [{ label: "Siège", tone: "gold" as const }] : [],
      }))} />
  );
}
