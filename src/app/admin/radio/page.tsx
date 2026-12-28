import Link from "next/link";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Radio } from "lucide-react";
import { pageSession } from "@/lib/admin/guard";
import { radioAdmin } from "@/lib/radio-server";
import { fmtDuration, onAir, PROGRAM_MODES, RADIO_KINDS } from "@/lib/radio";
import { groqConfigured } from "@/lib/radio-ai";
import { AdminForm } from "@/components/admin/AdminForm";
import { EditHeader } from "@/components/admin/AdminList";
import { Check, Select, Text } from "@/components/admin/fields";
import { AnalyzeTracks, RadioImporter } from "@/components/admin/RadioImporter";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { RadioTrackFields } from "@/components/admin/RadioTrackFields";
import { organizeAction, saveRadioSettingsAction, saveTrackAction, trackCommandAction } from "./actions";

export const metadata = { title: "Webradio — Administration" };
export const dynamic = "force-dynamic";

export default async function RadioAdmin() {
  const session = await pageSession("radio.manage", "/admin/radio");
  if (!session) return <NotAllowed />;
  const { settings: s, tracks, clips } = await radioAdmin(session.userId);
  const active = tracks.filter((t) => t.active);
  const loop = active.reduce((n, t) => n + t.duration, 0);
  const cur = s.onAir ? onAir(active, s.epoch, Date.now()) : null;
  const playingId = cur ? active[cur.index].id : null;
  const groq = groqConfigured();
  const todo = tracks.filter((t) => t.aiStatus !== "analysee").map((t) => t.id);

  return (
    <div className="container-page max-w-4xl py-8">
      <EditHeader back="/admin" backLabel="Tableau de bord" title="Webradio" view="/radio" />
      <p className="mt-2 text-sm text-slate-600">
        Les pistes actives passent en boucle, dans l&apos;ordre de la grille. Tous les auditeurs entendent la même chose au même moment,
        sur le site et dans l&apos;application. Modifier la grille ne coupe pas la piste en cours.
      </p>

      <AdminForm action={saveRadioSettingsAction} className="card mt-6 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${s.onAir ? "bg-red-600 text-white" : "bg-slate-200 text-slate-700"}`}>
            <Radio className="h-3.5 w-3.5" /> {s.onAir ? "À l'antenne" : "Hors antenne"}
          </span>
          {cur && <span className="text-sm text-slate-600">En ce moment : <b>{active[cur.index].title}</b></span>}
        </div>
        <Text label="Nom de la radio" name="name" defaultValue={s.name} required maxLength={80} />
        <Text label="Accroche (facultatif)" name="tagline" defaultValue={s.tagline} maxLength={200} placeholder="Prédications, louange et enseignements, jour et nuit." />
        <Check label="Diffuser (radio à l'antenne)" name="onAir" defaultChecked={s.onAir} />
      </AdminForm>

      <h2 className="mt-10 text-lg font-semibold text-msa-deep">Récupérer des audios</h2>
      {!groq && (
        <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          L&apos;analyse par Groq n&apos;est pas encore active : ajoutez la variable <code>GROQ_API_KEY</code> au projet sage-msa sur Vercel.
          En attendant, les pistes sont ajoutées sans classement.
        </p>
      )}
      <div className="card mt-3 p-5 sm:p-6"><RadioImporter mode={s.mode} groq={groq} /></div>

      <AdminForm action={organizeAction} submitLabel="Appliquer" className="card mt-6 p-5 sm:p-6">
        <Select label="Programmation" name="mode" defaultValue={s.mode} options={Object.entries(PROGRAM_MODES).map(([value, label]) => ({ value, label }))}
          hint="Par thème ou par série, la grille est réorganisée maintenant et après chaque import : les épisodes d'une série restent dans l'ordre, la louange est répartie entre les messages. La piste en cours n'est jamais coupée." />
      </AdminForm>

      <h2 className="mt-10 flex flex-wrap items-center gap-3 text-lg font-semibold text-msa-deep">
        Grille <span className="text-sm font-normal text-slate-500">· {active.length} piste{active.length > 1 ? "s" : ""} active{active.length > 1 ? "s" : ""}, boucle de {loop ? fmtDuration(loop) : "0:00"}</span>
        {groq && todo.length > 0 && <AnalyzeTracks ids={todo} label={`Analyser avec Groq (${todo.length})`} />}
      </h2>
      {tracks.length === 0 ? (
        <p className="card mt-3 p-5 text-sm text-slate-600">Aucune piste pour l&apos;instant : ajoutez la première ci-dessous.</p>
      ) : (
        <ol className="card mt-3 divide-y divide-slate-100">
          {tracks.map((t, i) => (
            <li key={t.id} className={`flex items-center gap-3 px-4 py-3 ${t.active ? "" : "opacity-50"}`}>
              <span className="w-6 text-right text-sm text-slate-400">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-msa-deep">
                  {t.id === playingId && <span className="mr-2 rounded bg-red-600 px-1.5 py-px text-[10px] font-bold text-white">EN COURS</span>}
                  {t.title}
                </p>
                <p className="truncate text-xs text-slate-500" title={t.summary ?? undefined}>
                  {[RADIO_KINDS[t.kind], t.artist, fmtDuration(t.duration), t.active ? null : "désactivée"].filter(Boolean).join(" · ")}
                  {t.theme && <span className="ml-2 rounded bg-msa-sky/10 px-1.5 py-px text-msa-blue">{t.theme}</span>}
                  {t.series && <span className="ml-1 rounded bg-msa-violet/10 px-1.5 py-px text-msa-violet">{t.series}{t.part ? ` · ${t.part}` : ""}</span>}
                  {t.aiStatus === "erreur" && <span className="ml-1 rounded bg-red-50 px-1.5 py-px text-red-700">analyse échouée</span>}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Cmd id={t.id} cmd="up" label="Monter" disabled={i === 0}><ArrowUp className="h-4 w-4" /></Cmd>
                <Cmd id={t.id} cmd="down" label="Descendre" disabled={i === tracks.length - 1}><ArrowDown className="h-4 w-4" /></Cmd>
                <Cmd id={t.id} cmd="toggle" label={t.active ? "Désactiver" : "Activer"}>{t.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</Cmd>
              </div>
              <Link href={`/admin/radio/${t.id}`} aria-label={`Modifier ${t.title}`} className="rounded p-1.5 hover:bg-slate-100"><Pencil className="h-4 w-4" /></Link>
            </li>
          ))}
        </ol>
      )}

      <h2 className="mt-10 text-lg font-semibold text-msa-deep">Ajouter une piste</h2>
      <AdminForm action={saveTrackAction} submitLabel="Ajouter à la grille" className="card mt-3 p-5 sm:p-6">
        <RadioTrackFields clips={clips} />
      </AdminForm>
    </div>
  );
}

function Cmd({ id, cmd, label, disabled, children }: { id: string; cmd: string; label: string; disabled?: boolean; children: React.ReactNode }) {
  return (
    <form action={trackCommandAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="cmd" value={cmd} />
      <button disabled={disabled} aria-label={label} title={label} className="rounded p-1.5 hover:bg-slate-100 disabled:opacity-30">{children}</button>
    </form>
  );
}
