import { getSession } from "@/lib/auth";
import { can, type Permission } from "@/lib/permissions";
import { AdminNav } from "@/components/admin/AdminNav";

const LINKS: { href: string; label: string; perm: Permission }[] = [
  { href: "/admin", label: "Tableau de bord", perm: "dashboard.view" },
  { href: "/admin/statistiques", label: "Statistiques", perm: "dashboard.view" },
  { href: "/admin/connexions", label: "Connexions", perm: "dashboard.view" },
  { href: "/admin/temoignages", label: "Témoignages", perm: "testimony.review" },
  { href: "/admin/extraits", label: "Vidéos", perm: "media.manage" },
  { href: "/admin/programmes", label: "Programmes", perm: "events.manage" },
  { href: "/admin/eglises", label: "Églises", perm: "events.manage" },
  { href: "/admin/eglises-locales", label: "Propositions des églises", perm: "church.review" },
  { href: "/admin/mon-eglise", label: "Mon église", perm: "church.submit" },
  { href: "/admin/intervenants", label: "Intervenants", perm: "events.manage" },
  { href: "/admin/news", label: "News", perm: "news.write" },
  { href: "/admin/bdm", label: "BTB Mag", perm: "magazine.manage" },
  { href: "/admin/bibliotheque", label: "Sophos", perm: "library.manage" },
  { href: "/admin/comprendre", label: "Comprendre la Bible", perm: "teaching.write" },
  { href: "/admin/direct", label: "Direct", perm: "media.manage" },
  { href: "/admin/radio", label: "Webradio", perm: "radio.manage" },
  { href: "/admin/priere", label: "Prière", perm: "prayer.moderate" },
  { href: "/admin/lecons", label: "Leçons du culte", perm: "lessons.manage" },
  { href: "/admin/dons", label: "Dons", perm: "platform.configure" },
  { href: "/admin/utilisateurs", label: "Comptes", perm: "users.manage" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const links = session ? LINKS.filter((l) => can(session.roles, l.perm)) : [];
  return (
    <>
      {links.length > 1 && <AdminNav links={links.map(({ href, label }) => ({ href, label }))} />}
      {children}
    </>
  );
}
