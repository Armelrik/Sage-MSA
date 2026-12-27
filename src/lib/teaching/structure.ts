import { BOOKS, type BibleBook } from "@/lib/bible/books";

// « Comprendre la Bible : de la vision globale à la révélation des principes ».
// Structure fixe de la méthode (niveaux, groupes de livres, rubriques d'une fiche) ;
// les textes sont rédigés dans l'administration (table teaching_entries).

export const MODULE = {
  title: "Comprendre la Bible",
  subtitle: "De la vision globale à la révélation des principes",
  verse: { ref: "Luc 24:45", text: "Alors il leur ouvrit l'esprit, afin qu'ils comprissent les Écritures." },
};

export type TeachingKind = "bible" | "testament" | "groupe" | "livre" | "theme" | "charte";
export type TeachingStatus = "brouillon" | "a_valider" | "publie";
export const STATUS_LABELS: Record<TeachingStatus, string> = { brouillon: "Brouillon", a_valider: "À valider", publie: "Publié" };
export const KIND_LABELS: Record<TeachingKind, string> = {
  bible: "La Bible entière", testament: "Testaments", groupe: "Groupes de livres", livre: "Fiches des 66 livres", theme: "Parcours par principes", charte: "Charte",
};

/** Les 7 niveaux du zoom progressif, et où chacun se travaille dans Sage MSA. */
export const LEVELS = [
  { n: "01", title: "La Bible entière", text: "Le dessein éternel de Dieu", href: "/comprendre#bible" },
  { n: "02", title: "Les deux Testaments", text: "La promesse et son accomplissement", href: "/comprendre#testaments" },
  { n: "03", title: "Les groupes de livres", text: "Les grandes dimensions de la révélation", href: "/comprendre#groupes" },
  { n: "04", title: "Les 66 livres", text: "Le message et la mission de chaque livre", href: "/comprendre#livres" },
  { n: "05", title: "Les chapitres et passages", text: "Le contexte et les enseignements", href: "/bible" },
  { n: "06", title: "Les versets et les mots", text: "La profondeur du texte biblique", href: "/bible/recherche" },
  { n: "07", title: "L'application personnelle", text: "La transformation à l'image de Christ", href: "/meditation" },
] as const;

export type Group = { key: string; name: string; from: number; to: number; testament: "AT" | "NT" };
/** Groupes de livres (ordre canonique protestant, 66 livres). */
export const GROUPS: Group[] = [
  { key: "pentateuque", name: "Pentateuque", from: 1, to: 5, testament: "AT" },
  { key: "historiques", name: "Livres historiques", from: 6, to: 17, testament: "AT" },
  { key: "poetiques", name: "Livres poétiques et sapientiaux", from: 18, to: 22, testament: "AT" },
  { key: "grands-prophetes", name: "Grands prophètes", from: 23, to: 27, testament: "AT" },
  { key: "petits-prophetes", name: "Petits prophètes", from: 28, to: 39, testament: "AT" },
  { key: "evangiles", name: "Évangiles", from: 40, to: 43, testament: "NT" },
  { key: "actes", name: "Actes des Apôtres", from: 44, to: 44, testament: "NT" },
  { key: "epitres-pauliniennes", name: "Épîtres pauliniennes", from: 45, to: 57, testament: "NT" },
  { key: "epitres-generales", name: "Épîtres générales", from: 58, to: 65, testament: "NT" },
  { key: "apocalypse", name: "Apocalypse", from: 66, to: 66, testament: "NT" },
];
export const groupBooks = (g: Group): BibleBook[] => BOOKS.slice(g.from - 1, g.to);
export const groupOf = (b: BibleBook): Group => GROUPS.find((g) => b.order >= g.from && b.order <= g.to)!;
export const groupByKey = (key: string) => GROUPS.find((g) => g.key === key);

/** Couleur d'un groupe (repère visuel commun au site et à l'application). */
export const GROUP_COLORS: Record<string, string> = {
  pentateuque: "#8A5A12", historiques: "#B4561F", poetiques: "#7043B5", "grands-prophetes": "#B3263E", "petits-prophetes": "#C2417A",
  evangiles: "#2454B5", actes: "#0E7C93", "epitres-pauliniennes": "#0F8A5F", "epitres-generales": "#4D7C0F", apocalypse: "#071D4D",
};

/** Les 14 rubriques de la fiche standardisée d'un livre. */
export const BOOK_SECTIONS = [
  { key: "identite", title: "Identité", hint: "Auteur, époque, destinataires et contexte historique." },
  { key: "resume", title: "Résumé", hint: "Le message du livre en quelques phrases." },
  { key: "objectif", title: "Objectif divin", hint: "Ce que le livre nous révèle du dessein de Dieu." },
  { key: "nature_dieu", title: "Nature de Dieu", hint: "Les attributs et le caractère de Dieu." },
  { key: "christologie", title: "Christologie", hint: "La place de Jésus dans le livre et dans le récit biblique." },
  { key: "anthropologie", title: "Anthropologie", hint: "Ce que le livre révèle de la nature et de la condition humaine." },
  { key: "principes_fondamentaux", title: "Principes fondamentaux", hint: "Les vérités doctrinales et morales." },
  { key: "principes_spirituels", title: "Principes spirituels", hint: "La foi, la prière, le discernement, l'autorité et la vie spirituelle." },
  { key: "principes_pratiques", title: "Principes pratiques", hint: "Le leadership, les relations, le travail et les décisions." },
  { key: "prophetique", title: "Dimension prophétique", hint: "Les promesses, prophéties et accomplissements." },
  { key: "connexions", title: "Connexions bibliques", hint: "Les liens avec les autres livres des Écritures." },
  { key: "transformation", title: "Transformation personnelle", hint: "Ce que le croyant doit comprendre, développer ou changer." },
  { key: "memorisation", title: "Mémorisation", hint: "Les versets fondamentaux à retenir." },
  { key: "meditation", title: "Méditation", hint: "Les questions à approfondir dans la prière." },
] as const;

/** Rubriques d'un groupe de livres. */
export const GROUP_SECTIONS = [
  { key: "principes_communs", title: "Principes communs" },
  { key: "particularites", title: "Particularités" },
  { key: "contribution", title: "Contribution au plan de Dieu" },
  { key: "applications", title: "Applications pour le chrétien d'aujourd'hui" },
] as const;

// Contenu (jsonb) selon le type de fiche
export type Axis = { name: string; message: string; development: string };
export type BibleContent = { conclusion: string; refs: string[]; axes: Axis[]; testamentsNote: string; foundingText: string };
export type TestamentContent = { label: string; principles: string[] };
export type GroupContent = { dimension: string; sections: Record<string, string> };
export type PrincipleRow = { principle: string; ref: string; teaching: string };
export type ConnectionRow = { from: string; to: string; ref: string };
export type BookContent = { centralIdea: string; sections: Record<string, string>; principles: PrincipleRow[]; connections: ConnectionRow[] };
export type ThemeContent = { items: string[] };
export type CharterContent = { foundations: string[]; distinctions: { title: string; text: string }[] };

export type TeachingEntry<C = Record<string, unknown>> = {
  id: string; kind: TeachingKind; key: string; title: string; subtitle: string; summary: string; content: C;
  position: number; status: TeachingStatus; updatedAt: string;
};
