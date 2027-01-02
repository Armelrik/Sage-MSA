// Navigation du site, partagée par la barre du haut, le menu mobile et le pied de page.

export const BTB_URL = process.env.NEXT_PUBLIC_BTB_URL ?? "https://collectifdesfreresenchrist.com";

export type NavItem = { href: string; label: string; desc?: string; external?: boolean };
export type NavGroup = { label: string; href?: string; items?: NavItem[] };

export const NAV: NavGroup[] = [
  { label: "Accueil", href: "/" },
  { label: "Témoignages", href: "/temoignages" },
  {
    label: "Bible", items: [
      { href: "/bible", label: "Lire la Bible", desc: "Quatre versions, chapitres lus en couleur" },
      { href: "/comprendre", label: "Comprendre la Bible", desc: "De la vision globale aux principes" },
      { href: "/meditation", label: "Méditation du jour", desc: "Étude, notes et mémorisation" },
      { href: "/bible/recherche", label: "Rechercher un verset" },
    ],
  },
  {
    label: "Écouter", items: [
      { href: "/direct", label: "Culte en direct", desc: "Les cultes retransmis en vidéo" },
      { href: "/radio", label: "Radio MSA", desc: "En continu, jour et nuit" },
      { href: "/ecouter", label: "Prédications audio", desc: "À écouter écran éteint" },
      { href: "/extraits", label: "Extraits vidéo", desc: "Prédications et services prophétiques" },
    ],
  },
  {
    label: "Communauté", items: [
      { href: "/priere", label: "Sujets de prière", desc: "« Je prie pour toi »" },
      { href: "/lecons", label: "Leçons du culte", desc: "La question de la semaine, vos réponses, vos votes" },
      { href: "/lecons/classement", label: "Classement", desc: "Les membres et les églises de la semaine" },
    ],
  },
  {
    label: "Ministère", items: [
      { href: "/programmes", label: "Programmes", desc: "Cultes, conférences, inscriptions" },
      { href: "/eglises", label: "Nos églises" },
      { href: "/news", label: "News MSA", desc: "Actualités du ministère" },
      { href: "/bdm", label: "BTB Mag", desc: "Le magazine du Collectif des Frères en Christ" },
      { href: "/bibliotheque", label: "Bibliothèque Sophos", desc: "Les livres du Pst Jacques Amessan" },
    ],
  },
];

/** Lien actif : la page elle-même ou l'une de ses sous-pages. */
export function isActive(path: string, href: string) {
  if (href === "/") return path === "/";
  if (href === "/bible") return path === "/bible" || (path.startsWith("/bible/") && !path.startsWith("/bible/recherche"));
  return path === href || path.startsWith(`${href}/`);
}
export const groupActive = (path: string, g: NavGroup) => (g.href ? isActive(path, g.href) : !!g.items?.some((i) => isActive(path, i.href)));
