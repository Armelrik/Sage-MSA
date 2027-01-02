import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getChurches, getEvents, getMySubmissions } from "@/lib/data";
import { hasDatabase } from "@/lib/db";
import { ROLE_LABELS, STATUS_LABELS, can } from "@/lib/permissions";
import { logoutAction } from "@/app/connexion/actions";
import { PersonalSummary } from "@/components/PersonalSummary";
import { myRegisteredEventIds } from "@/lib/community";
import { EventRow } from "@/components/cards";
import { NotificationPreferences } from "@/components/NotificationPreferences";
import { emailReady } from "@/lib/notify/deliver";
import { ChangePassword } from "@/components/ChangePassword";
import { DeleteAccount } from "@/components/DeleteAccount";

export const metadata = { title: "Mon espace", robots: { index: false } };

export default async function MySpacePage() {
  const session = await getSession();
  if (!session) redirect("/connexion?next=/mon-espace");
  const [submissions, churches, regIds, events] = await Promise.all([getMySubmissions(session), getChurches(), myRegisteredEventIds(session), getEvents()]);
  const myEvents = events.filter((e) => regIds.includes(e.id) && new Date(e.endsAt ?? e.startsAt).getTime() >= Date.now()).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const synced = !session.demo && hasDatabase();
  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <h1 className="section-title">Bonjour {session.name.split(" ")[0]}</h1>
          <p className="text-sm text-slate-500">{session.roles.map((r) => ROLE_LABELS[r]).join(" · ")}{session.demo ? " · démonstration" : ""}</p>
        </div>
        <div className="ml-auto flex gap-2">
          {can(session.roles, "dashboard.view") && <Link href="/admin" className="btn btn-ghost">Administration</Link>}
          {can(session.roles, "church.submit") && <Link href="/admin/mon-eglise" className="btn btn-ghost">Espace de mon église</Link>}
          <form action={logoutAction}><button className="btn btn-ghost"><LogOut className="h-4 w-4" /> Déconnexion</button></form>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section>
            <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold text-msa-deep">Mes témoignages soumis</h2><Link href="/temoignages/soumettre" className="text-sm text-msa-sky">+ Nouveau</Link></div>
            <ul className="card divide-y divide-slate-100">
              {submissions.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 p-4">
                  <span className="font-medium">{t.title}</span>
                  <span className={`chip text-xs ${t.status === "complement_demande" ? "bg-amber-100 text-amber-800" : t.status === "rejete" ? "bg-red-100 text-red-800" : t.status === "publie" ? "bg-emerald-100 text-emerald-800" : "bg-msa-mist"}`}>{STATUS_LABELS[t.status]}</span>
                </li>
              ))}
              {!submissions.length && <li className="p-4 text-sm text-slate-500">Aucune soumission.</li>}
            </ul>
          </section>
          {myEvents.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold text-msa-deep">Mes inscriptions</h2>
              <div className="card divide-y divide-slate-100 p-2">{myEvents.map((e) => <EventRow key={e.id} e={e} />)}</div>
            </section>
          )}
          <PersonalSummary />
        </div>
        <aside id="preferences" className="space-y-6">
          <NotificationPreferences synced={synced} emailEnabled={emailReady()} churches={churches.map((c) => ({ id: c.id, name: c.name }))} />
          {synced && <ChangePassword />}
          {synced && <DeleteAccount />}
        </aside>
      </div>
    </div>
  );
}
