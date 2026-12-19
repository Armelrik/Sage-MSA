import Link from "next/link";
import { getCategories, getChurches, getEvents, getSpeakers } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { TestimonyWizard } from "./TestimonyWizard";

export const metadata = { title: "Partager un témoignage" };

export default async function SubmitPage() {
  const [session, churches, events, speakers, categories] = await Promise.all([getSession(), getChurches(), getEvents(), getSpeakers(), getCategories()]);
  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="section-title">Partager mon témoignage</h1>
      <p className="mt-2 text-slate-600">Votre récit sera examiné par le comité MSA avant toute publication. Vous pouvez choisir une publication anonyme.</p>
      {!session && (
        <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          Vous devez être connecté pour envoyer votre témoignage et suivre son statut. <Link className="font-semibold underline" href="/connexion?next=/temoignages/soumettre">Se connecter ou créer un compte</Link>
        </div>
      )}
      <TestimonyWizard
        defaultName={session?.name ?? ""}
        canUpload={!!session && !session.demo}
        churches={churches.map((c) => ({ id: c.id, name: c.name }))}
        events={events.map((e) => ({ id: e.id, name: e.name, date: e.startsAt.slice(0, 10), speakerIds: e.speakerIds, churchId: e.churchId, venue: e.venue }))}
        speakers={speakers.map((s) => ({ id: s.id, name: s.name }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />
    </div>
  );
}
