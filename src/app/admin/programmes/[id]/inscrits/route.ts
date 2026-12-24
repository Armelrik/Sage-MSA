import { getSession } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { listRegistrants } from "@/lib/community";

const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;

/** Export CSV des inscrits (ouvrable dans Excel : séparateur « ; », BOM UTF-8). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !can(session.roles, "events.manage")) return new Response("Accès refusé", { status: 403 });
  const rows = await listRegistrants(session, (await params).id);
  const csv = ["Nom;E-mail;Téléphone;Places;Inscrit le", ...rows.map((r) => [r.name, r.email, r.phone, r.seats, r.createdAt.slice(0, 16).replace("T", " ")].map(cell).join(";"))].join("\r\n");
  return new Response("\uFEFF" + csv, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=inscrits.csv", "cache-control": "no-store" },
  });
}
