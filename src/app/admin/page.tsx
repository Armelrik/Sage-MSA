import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDashboardStats } from "@/lib/data";
import { can, ROLE_LABELS } from "@/lib/permissions";
import { hasDatabase } from "@/lib/db";

export const metadata = { title: "Administration", robots: { index: false } };

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect("/connexion?next=/admin");
  if (!can(session.roles, "dashboard.view") && can(session.roles, "church.submit")) redirect("/admin/mon-eglise");
  if (!can(session.roles, "dashboard.view")) return <p className="container-page py-16 text-center">Accès réservé aux équipes MSA.</p>;
  const s = await getDashboardStats(session);
  const kpis = [
    ["Témoignages", s.testimonies], ["En attente", s.pending], ["Publiés", s.published], ["Extraits", s.clips], ["Programmes", s.events],
    ["Églises", s.churches], ["Membres", s.members], ["Actualités", s.news], ["Consultations", s.views], ["Partages", s.shares],
  ] as const;
  const tools = [
    { href: "/admin/temoignages", title: "Modération des témoignages", desc: "Vérifier, demander un complément, valider, publier.", perm: "testimony.review" },
    { href: "/admin/news", title: "News MSA", desc: "Rédiger, programmer et publier les actualités.", perm: "news.write" },
    { href: "/admin/extraits", title: "Prédications et extraits", desc: "Ajouter une vidéo, la découper, l'associer aux témoignages.", perm: "media.manage" },
    { href: "/admin/programmes", title: "Programmes", desc: "Créer et modifier les cultes, conventions et veillées.", perm: "events.manage" },
    { href: "/admin/eglises", title: "Églises et intervenants", desc: "Gérer le référentiel du réseau.", perm: "events.manage" },
    { href: "/admin/bibliotheque", title: "Bibliothèque Sophos", desc: "Les livres du Pasteur Jacques Amessan : couverture, présentation, lecture, achat.", perm: "library.manage" },
    { href: "/admin/direct", title: "Culte en direct", desc: "Lancer le direct YouTube ou Facebook : bandeau « En direct » et notification aux membres.", perm: "media.manage" },
    { href: "/admin/radio", title: "Webradio", desc: "Grille de diffusion en continu : prédications, louange, enseignements ; antenne ouverte ou fermée.", perm: "radio.manage" },
    { href: "/admin/comprendre", title: "Comprendre la Bible", desc: "Fiches des 66 livres, groupes, parcours par principes : rédaction et validation par le comité.", perm: "teaching.write" },
    { href: "/admin/bdm", title: "BTB Mag", desc: "Publier les éditions (couverture, PDF ou lien).", perm: "magazine.manage" },
    { href: "/admin/eglises-locales", title: "Propositions des églises locales", desc: "Programmes et annonces proposés par les responsables d'église : publier ou refuser avec un mot.", perm: "church.review" },
    { href: "/admin/lecons", title: "Leçons du culte", desc: "La question de la semaine sur le dernier culte : publier, clore, modérer les réponses signalées.", perm: "lessons.manage" },
    { href: "/admin/priere", title: "Sujets de prière", desc: "Sujets signalés par les membres : rétablir ou masquer.", perm: "prayer.moderate" },
    { href: "/admin/dons", title: "Dons et offrandes", desc: "Lien vers la plateforme de dons de la MSA et autres moyens de donner.", perm: "platform.configure" },
    { href: "/admin/utilisateurs", title: "Comptes et rôles", desc: "Attribuer les rôles, suspendre un compte, réinitialiser un mot de passe.", perm: "users.manage" },
    { href: "/admin/statistiques", title: "Statistiques", desc: "Témoignages, audience, communauté, notifications.", perm: "dashboard.view" },
    { href: "/admin/connexions", title: "Connexions et fréquentation", desc: "Visiteurs par jour, pages vues, appareils, provenance, connexions aux comptes.", perm: "dashboard.view" },
  ] as const;
  return (
    <div className="container-page py-8">
      <h1 className="section-title">Tableau de bord</h1>
      <p className="text-sm text-slate-500">{session.name} — {session.roles.map((r) => ROLE_LABELS[r]).join(", ")}{!hasDatabase() ? " · données de démonstration" : ""}</p>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {kpis.map(([label, value]) => <div key={label} className="card p-4"><p className="text-2xl font-bold text-msa-blue">{value}</p><p className="text-sm text-slate-500">{label}</p></div>)}
      </div>
      <h2 className="mb-3 mt-10 text-lg font-semibold text-msa-deep">Outils</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {tools.map((t) => {
          const allowed = can(session.roles, t.perm);
          return allowed ? (
            <Link key={t.href} href={t.href} className="card p-5 hover:ring-msa-sky"><p className="font-semibold text-msa-deep">{t.title}</p><p className="text-sm text-slate-500">{t.desc}</p></Link>
          ) : (
            <div key={t.href} className="card p-5 opacity-50"><p className="font-semibold">{t.title}</p><p className="text-sm text-slate-500">Non autorisé pour votre rôle.</p></div>
          );
        })}
      </div>
      <p className="mt-8 text-xs text-slate-500">Gouvernance : seul le comité MSA valide et publie les témoignages ; seule l&apos;équipe éditoriale centrale publie les News. Le rôle technique ne confère aucun droit éditorial. Toutes les décisions sont historisées.</p>
    </div>
  );
}
