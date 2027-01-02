import { pageSession } from "@/lib/admin/guard";
import { refOptions } from "@/lib/admin/refs";
import { currentLive, pastLives } from "@/lib/live";
import { AdminForm } from "@/components/admin/AdminForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { Select, Text } from "@/components/admin/fields";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { deleteLiveAction, startLiveAction, updateLiveAction } from "./actions";
import { EndLiveButton } from "./EndLiveButton";

export const metadata = { title: "Direct — Administration" };
export const dynamic = "force-dynamic";

const fmt = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });

export default async function LiveAdmin() {
  const session = await pageSession("media.manage", "/admin/direct");
  if (!session) return <NotAllowed />;
  const [live, past, refs] = await Promise.all([currentLive(), pastLives(20), refOptions(session)]);
  const events = refs.events;
  return (
    <div className="container-page max-w-3xl space-y-8 py-8">
      <div>
        <h2 className="font-display text-xl font-bold text-msa-ink">Culte en direct</h2>
        <p className="text-sm text-slate-500">Collez le lien du direct YouTube ou Facebook au moment où il commence. Le site et l&apos;application affichent aussitôt un bandeau « En direct » et les membres reçoivent une notification sur leur téléphone. Le bandeau disparaît quand vous terminez le direct, ou seul au bout de 8 heures.</p>
      </div>

      {live ? (
        <section className="card border-2 border-red-200 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 font-bold text-red-700">
              <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-600" /></span>
              En direct depuis le {fmt(live.startedAt)}
            </p>
            <EndLiveButton />
          </div>
          {!live.embedUrl && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Ce lien ne peut pas être intégré au site : les membres verront un bouton « Ouvrir le direct ». Pour YouTube, utilisez le lien de la vidéo en direct (youtube.com/live/… ou watch?v=…), pas celui de la chaîne.</p>}
          <AdminForm action={updateLiveAction} className="mt-5" submitLabel="Corriger le direct">
            <input type="hidden" name="id" value={live.id} />
            <Text label="Titre" name="title" defaultValue={live.title} required />
            <Text label="Lien du direct" name="url" type="url" defaultValue={live.url} required />
            <Select label="Programme" name="eventId" defaultValue={live.eventId ?? ""} empty="— Aucun —" options={events} />
          </AdminForm>
        </section>
      ) : (
        <section className="card p-5 sm:p-6">
          <h3 className="font-semibold text-msa-deep">Lancer un direct</h3>
          <AdminForm action={startLiveAction} className="mt-4" submitLabel="Lancer le direct et notifier les membres">
            <Text label="Titre" name="title" defaultValue="Culte du dimanche" required />
            <Text label="Lien du direct (YouTube ou Facebook)" name="url" type="url" required placeholder="https://www.youtube.com/live/…" hint="YouTube : le lien de la vidéo en direct (Partager → Copier le lien). Facebook : le lien de la vidéo en direct de la page." />
            <Select label="Programme (facultatif)" name="eventId" empty="— Aucun —" options={events} hint="Relie le direct au programme : les membres qui suivent cette église sont notifiés." />
          </AdminForm>
        </section>
      )}

      <section>
        <h3 className="text-lg font-semibold text-msa-deep">Directs précédents</h3>
        {past.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucun direct pour l&apos;instant.</p> : (
          <ul className="mt-3 divide-y divide-slate-100 rounded-2xl bg-white shadow-card">{past.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 p-4">
              <span className="min-w-0 flex-1"><span className="block font-semibold text-msa-deep">{l.title}</span>
                <span className="block text-xs text-slate-500">{fmt(l.startedAt)}{l.endedAt ? ` → ${new Date(l.endedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" })}` : ""} · <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-msa-sky">lien</a></span></span>
              <DeleteButton action={deleteLiveAction} id={l.id} confirm="Retirer ce direct de l'historique ?" label="Retirer" />
            </li>))}</ul>
        )}
      </section>
    </div>
  );
}
