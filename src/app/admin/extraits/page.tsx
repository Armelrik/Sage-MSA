import Link from "next/link";
import { Plus } from "lucide-react";
import { pageSession } from "@/lib/admin/guard";
import { listClips, PLACEHOLDER } from "@/lib/admin/clips";
import { CLIP_KIND_LABELS } from "@/lib/labels";
import { formatTimecode } from "@/lib/video";
import { NotAllowed } from "@/components/admin/NotAllowed";

export const metadata = { title: "Vidéos — Administration" };

export default async function AdminClips({ searchParams }: { searchParams: Promise<{ supprime?: string }> }) {
  const session = await pageSession("media.manage", "/admin/extraits");
  if (!session) return <NotAllowed />;
  const [{ supprime }, clips] = await Promise.all([searchParams, listClips(session)]);
  return (
    <div className="container-page space-y-5 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-msa-ink">Prédications et extraits</h2>
          <p className="text-sm text-slate-600">{clips.length} vidéo{clips.length > 1 ? "s" : ""}. Les vidéos restent sur YouTube ou Facebook ; Sage MSA en garde le lien et le découpage.</p>
        </div>
        <Link href="/admin/extraits/nouveau" className="btn btn-primary"><Plus className="h-4 w-4" /> Ajouter une vidéo</Link>
      </div>
      {supprime && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Vidéo supprimée.</p>}
      <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {clips.map((c) => (
          <li key={c.id}>
            <Link href={`/admin/extraits/${c.id}`} className="flex items-center gap-4 p-3 hover:bg-msa-mist">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.cover_url ?? "/brand/icon-192.png"} alt="" className="h-14 w-24 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-msa-ink">{c.title}</p>
                <p className="text-xs text-slate-500">
                  {CLIP_KIND_LABELS[c.kind] ?? c.kind} ·{" "}
                  {c.is_full_video ? `Intégrale${c.full_duration ? ` ${c.full_duration}` : ""}` : `${formatTimecode(c.start_seconds)} → ${c.end_seconds != null ? formatTimecode(c.end_seconds) : "fin"}`}
                  {c.recorded_on && ` · ${new Date(c.recorded_on).toLocaleDateString("fr-FR", { timeZone: "UTC" })}`}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
                {String(c.url).includes(PLACEHOLDER) && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">Lien à renseigner</span>}
                <span className={`rounded-full px-2 py-0.5 ${c.published ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{c.published ? "Publiée" : "Brouillon"}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
