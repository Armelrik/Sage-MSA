import { pageSession } from "@/lib/admin/guard";
import { listSpeakers } from "@/lib/admin/network";
import { AdminList } from "@/components/admin/AdminList";
import { NotAllowed } from "@/components/admin/NotAllowed";

export const metadata = { title: "Intervenants — Administration" };

export default async function AdminSpeakers({ searchParams }: { searchParams: Promise<{ supprime?: string }> }) {
  const session = await pageSession("events.manage", "/admin/intervenants");
  if (!session) return <NotAllowed />;
  const [{ supprime }, rows] = await Promise.all([searchParams, listSpeakers(session)]);
  return (
    <AdminList title="Intervenants" base="/admin/intervenants" addLabel="Nouvel intervenant" deleted={!!supprime} round
      items={rows.map((s) => ({ id: s.id, title: s.name, image: s.photo_url, meta: `${s.role || "—"} · ${s.events} programme(s) · ${s.clips} vidéo(s)` }))} />
  );
}
