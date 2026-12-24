import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { pageSession } from "@/lib/admin/guard";
import { getClipForEdit, publishedTestimonies, type AdminClip } from "@/lib/admin/clips";
import { refOptions } from "@/lib/admin/refs";
import { CLIP_KIND_LABELS, toOptions } from "@/lib/labels";
import { formatTimecode } from "@/lib/video";
import { AdminForm } from "@/components/admin/AdminForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { ImageField } from "@/components/admin/ImageField";
import { ClipSourceFields } from "@/components/admin/ClipSourceFields";
import { Area, Check, Grid, Select, Text } from "@/components/admin/fields";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { deleteClipAction, saveClipAction } from "../actions";
import { PLACEHOLDER } from "@/lib/admin/clips";

export const metadata = { title: "Vidéo — Administration" };

const EMPTY: AdminClip = {
  id: "", slug: "", title: "", description: "", kind: "predication", url: "", published: true, isFullVideo: true, startSeconds: 0,
  endSeconds: null, fullDuration: null, cover: null, audioUrl: null, eventId: null, speakerId: null, churchId: null, date: null, verses: "", testimonyIds: [],
};

export default async function EditClip({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const { id } = await params;
  const session = await pageSession("media.manage", `/admin/extraits/${id}`);
  if (!session) return <NotAllowed />;
  const isNew = id === "nouveau";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [clip, refs, testimonies, { cree }] = await Promise.all([
    isNew ? EMPTY : getClipForEdit(session, id), refOptions(session), publishedTestimonies(session), searchParams,
  ]);
  if (!clip) notFound();
  const placeholder = clip.url.includes(PLACEHOLDER);
  return (
    <div className="container-page max-w-3xl py-8">
      <Link href="/admin/extraits" className="inline-flex items-center gap-1 text-sm text-msa-sky"><ArrowLeft className="h-4 w-4" /> Toutes les vidéos</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold text-msa-ink">{isNew ? "Ajouter une vidéo" : clip.title}</h2>
        {!isNew && clip.published && <Link href={`/extraits/${clip.slug}`} className="inline-flex items-center gap-1 text-sm text-msa-sky">Voir sur le site <ExternalLink className="h-4 w-4" /></Link>}
      </div>
      {cree && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Vidéo créée.</p>}
      {placeholder && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Le lien de cette vidéo n&apos;est pas encore renseigné : collez l&apos;adresse YouTube ou Facebook ci-dessous.</p>}
      <AdminForm action={saveClipAction} className="card mt-6 p-5 sm:p-6"
        extra={!isNew && <DeleteButton action={deleteClipAction} id={clip.id} confirm="Supprimer définitivement cette vidéo ? Les témoignages associés restent publiés." />}>
        <input type="hidden" name="id" value={clip.id} />
        <ClipSourceFields url={placeholder ? "" : clip.url} title={clip.title} full={clip.isFullVideo}
          start={formatTimecode(clip.startSeconds)} end={clip.endSeconds != null ? formatTimecode(clip.endSeconds) : ""} fullDuration={clip.fullDuration ?? ""} />
        <Grid>
          <Select label="Type" name="kind" defaultValue={clip.kind} options={toOptions(CLIP_KIND_LABELS)} />
          <Text label="Date de la prédication" name="date" type="date" required defaultValue={clip.date ?? new Date().toISOString().slice(0, 10)} />
        </Grid>
        <Area label="Description" name="description" defaultValue={clip.description} rows={3} />
        <Grid cols={3}>
          <Select label="Programme" name="eventId" defaultValue={clip.eventId} options={refs.events} empty="—" />
          <Select label="Intervenant" name="speakerId" defaultValue={clip.speakerId} options={refs.speakers} empty="—" />
          <Select label="Église" name="churchId" defaultValue={clip.churchId} options={refs.churches} empty="—" />
        </Grid>
        <ImageField label="Image de couverture" name="cover" defaultValue={clip.cover} hint="Laissez vide pour utiliser la miniature YouTube." />
        <Text label="Fichier audio de la prédication (facultatif)" name="audioUrl" type="url" defaultValue={clip.audioUrl} placeholder="https://…/predication.mp3"
          hint="Lien direct vers un fichier MP3 hébergé en ligne (podcast, archive). Les membres pourront l'écouter écran éteint, sur le site et dans l'application." />
        <Area label="Versets cités" name="verses" defaultValue={clip.verses} rows={2} hint="Séparez par « ; » ou un retour à la ligne. Exemple : Marc 5:34 ; Psaumes 23" />
        <fieldset>
          <legend className="label">Témoignages liés à cette vidéo</legend>
          {testimonies.length === 0 ? <p className="text-sm text-slate-500">Aucun témoignage publié.</p> : (
            <div className="max-h-56 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-3 text-sm">
              {testimonies.map((t) => (
                <label key={t.id} className="flex items-start gap-2">
                  <input type="checkbox" name="testimonies" value={t.id} defaultChecked={clip.testimonyIds.includes(t.id)} className="mt-1" /> {t.title}
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <Check label="Publiée sur le site (les abonnés sont notifiés)" name="published" defaultChecked={clip.published} />
      </AdminForm>
    </div>
  );
}
