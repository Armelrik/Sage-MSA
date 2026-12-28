import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getChurches, getModerationQueue } from "@/lib/data";
import { can, nextStatuses, STATUS_LABELS } from "@/lib/permissions";
import { formatRef } from "@/lib/bible/refs";
import { ModerationButtons } from "./ModerationButtons";
import { FeatureButton } from "./FeatureButton";
import { TestimonyAttachments } from "./Attachments";
import { testimonyFiles } from "@/lib/storage";

export const metadata = { title: "Modération des témoignages", robots: { index: false } };

export default async function ModerationPage() {
  const session = await getSession();
  if (!session) redirect("/connexion?next=/admin/temoignages");
  if (!can(session.roles, "testimony.review") && !can(session.roles, "media.manage")) return <p className="container-page py-16 text-center">Accès réservé au comité MSA.</p>;
  const [queue, churches] = await Promise.all([getModerationQueue(session), getChurches()]);
  const files = await testimonyFiles(session, queue.map((t) => t.id)).catch(() => []);
  const canPublishPhotos = can(session.roles, "testimony.review");
  const canFeature = can(session.roles, "testimony.publish");
  return (
    <div className="container-page py-8">
      <h1 className="section-title">Modération des témoignages</h1>
      <p className="text-sm text-slate-500">« Mettre à la une » place un témoignage publié en tête de l&apos;accueil et de la page Témoignages. Le comité MSA détient seul l&apos;autorité de validation et de publication. Chaque décision est historisée.</p>
      <div className="mt-6 space-y-3">
        {queue.map((t) => {
          const next = nextStatuses(t.status, { roles: session.roles, isOwner: false });
          return (
            <div key={t.id} className="card p-5">
              <div className="flex flex-wrap items-start gap-3">
                <div className="flex-1">
                  <p className="font-semibold text-msa-deep">{t.title}</p>
                  <p className="text-sm text-slate-500">{t.publicName} · {churches.find((c) => c.id === t.churchId)?.name} · {t.verses.map(formatRef).join(", ")}</p>
                  <p className="mt-1 text-sm">{t.summary}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="chip bg-msa-mist text-xs">{STATUS_LABELS[t.status]}</span>
                  {canFeature && t.status === "publie" && <FeatureButton id={t.id} featured={!!t.featuredAt} />}
                </div>
              </div>
              <TestimonyAttachments files={files.filter((f) => f.testimonyId === t.id)} canPublish={canPublishPhotos} />
              {next.length > 0 ? <ModerationButtons id={t.id} next={next.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
                : <p className="mt-3 text-xs text-slate-400">Aucune action disponible pour votre rôle.</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
