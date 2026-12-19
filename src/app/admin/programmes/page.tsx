import { pageSession } from "@/lib/admin/guard";
import { listEvents } from "@/lib/admin/network";
import { EVENT_STATUS_LABELS, EVENT_TYPE_LABELS } from "@/lib/labels";
import { AdminList } from "@/components/admin/AdminList";
import { NotAllowed } from "@/components/admin/NotAllowed";

export const metadata = { title: "Programmes — Administration" };

export default async function AdminEvents({ searchParams }: { searchParams: Promise<{ supprime?: string }> }) {
  const session = await pageSession("events.manage", "/admin/programmes");
  if (!session) return <NotAllowed />;
  const [{ supprime }, rows] = await Promise.all([searchParams, listEvents(session)]);
  return (
    <AdminList title="Programmes" base="/admin/programmes" addLabel="Nouveau programme" deleted={!!supprime}
      intro="Cultes, conventions, veillées et invitations. Les heures sont saisies en heure d'Abidjan (GMT)."
      items={rows.map((e) => ({
        id: e.id, title: e.name, image: e.poster_url,
        meta: `${EVENT_TYPE_LABELS[e.type] ?? e.type} · ${new Date(e.starts_at).toLocaleString("fr-FR", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" })} · ${e.city} · ${e.clips} vidéo(s)`,
        badges: [...(e.featured ? [{ label: "À la une", tone: "gold" as const }] : []),
          { label: EVENT_STATUS_LABELS[e.status], tone: e.status === "annule" ? "warn" as const : e.status === "termine" ? "off" as const : "ok" as const }],
      }))} />
  );
}
