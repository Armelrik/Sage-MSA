import { notFound } from "next/navigation";
import { pageSession, toInput } from "@/lib/admin/guard";
import { withUser } from "@/lib/db";
import { refOptions } from "@/lib/admin/refs";
import { getQuestion, listAnswers } from "@/lib/lessons";
import { AdminForm } from "@/components/admin/AdminForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { EditHeader } from "@/components/admin/AdminList";
import { Area, Grid, Select, Text } from "@/components/admin/fields";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { deleteQuestionAction, saveQuestionAction } from "../actions";
import { ModerateAnswer } from "../ModerateAnswer";

export const metadata = { title: "Question — Leçons du culte" };
export const dynamic = "force-dynamic";

/** Prochain dimanche 18 h (GMT) : clôture par défaut d'une nouvelle question. */
function nextSunday() {
  const d = new Date(); d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7 || 7)); d.setUTCHours(18, 0, 0, 0); return d.toISOString();
}

export default async function EditQuestion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const { id } = await params;
  const session = await pageSession("lessons.manage", `/admin/lecons/${id}`);
  if (!session) return <NotAllowed />;
  const isNew = id === "nouveau";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [q, refs, { cree }, raw] = await Promise.all([
    isNew ? null : getQuestion(session, id), refOptions(session), searchParams,
    isNew ? null : withUser(session.userId, async (c) => (await c.query("select event_id, clip_id from lesson_questions where id = $1", [id])).rows[0]),
  ]);
  if (!isNew && !q) notFound();
  const clips = await withUser(session.userId, async (c) => (await c.query("select id, title, recorded_on from video_clips order by recorded_on desc nulls last limit 200")).rows);
  const answers = q ? await listAnswers(session, q.id) : [];
  return (
    <div className="container-page max-w-3xl py-8">
      <EditHeader back="/admin/lecons" backLabel="Toutes les questions" title={isNew ? "Nouvelle question" : q!.title} created={!!cree} view={q?.status === "publie" ? `/lecons/${id}` : undefined} />
      <AdminForm action={saveQuestionAction} className="card mt-6 p-5 sm:p-6"
        extra={<>
          {(isNew || q!.status === "brouillon") && <button name="publish" value="1" className="btn btn-gold">Publier et notifier les membres</button>}
          {!isNew && <DeleteButton action={deleteQuestionAction} id={id} confirm="Supprimer cette question, toutes ses réponses et leurs votes ? Les points correspondants disparaîtront." />}
        </>}>
        <input type="hidden" name="id" value={isNew ? "" : id} />
        <Text label="Question" name="title" defaultValue={q?.title} required maxLength={200} placeholder="Quelles leçons tirez-vous du culte de dimanche ?" />
        <Area label="Contexte (facultatif)" name="context" defaultValue={q?.context} rows={3} hint="Thème du message, passage lu, orateur… Affiché sous la question." />
        <Grid>
          <Select label="Culte concerné" name="eventId" defaultValue={raw?.event_id} empty="— Aucun —" options={refs.events} />
          <Select label="Prédication à revoir" name="clipId" defaultValue={raw?.clip_id} empty="— Aucune —"
            options={clips.map((c) => ({ value: c.id, label: c.recorded_on ? `${c.title} (${new Date(c.recorded_on).toLocaleDateString("fr-FR", { timeZone: "UTC" })})` : c.title }))} />
        </Grid>
        <Grid>
          <Text label="Ouverture (heure d'Abidjan)" name="opensAt" type="datetime-local" defaultValue={toInput(q?.opensAt ?? new Date().toISOString())} required />
          <Text label="Clôture des réponses et des votes" name="closesAt" type="datetime-local" defaultValue={toInput(q?.closesAt ?? nextSunday())} required />
        </Grid>
        <Select label="Statut" name="status" defaultValue={q?.status ?? "brouillon"} options={[{ value: "brouillon", label: "Brouillon (invisible)" }, { value: "publie", label: "Publiée" }]}
          hint="À la publication, les membres reçoivent une notification. Une question dont l'ouverture est future n'apparaît qu'à cette date." />
      </AdminForm>

      {q && (
        <section className="mt-8">
          <h3 className="text-lg font-semibold text-msa-deep">Réponses ({answers.length})</h3>
          {answers.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucune réponse pour l&apos;instant.</p> : (
            <ul className="mt-3 space-y-3">{answers.map((a) => (
              <li key={a.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-msa-deep">{a.authorName}</span>{a.church && <span>· {a.church}</span>}
                  <span>· {a.voteCount} vote{a.voteCount > 1 ? "s" : ""}</span>
                  {a.reportCount > 0 && <span className="text-amber-700">· {a.reportCount} signalement{a.reportCount > 1 ? "s" : ""}</span>}
                  {a.status === "masque" && <span className="chip bg-red-50 text-red-700">Masquée</span>}
                  <span className="ml-auto"><ModerateAnswer id={a.id} hidden={a.status === "masque"} /></span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-800">{a.body}</p>
              </li>))}</ul>
          )}
        </section>
      )}
    </div>
  );
}
