import type { TestimonyStatus } from "@/lib/types";

// Rôles et permissions (cahier des charges §16.2). Toute vérification se fait
// côté serveur ; la base applique en plus des politiques RLS équivalentes.

export type Role = "super_admin" | "comite" | "media" | "editorial" | "responsable_eglise" | "contributeur";

export type Permission =
  | "platform.configure"
  | "users.manage"
  | "testimony.submit"
  | "testimony.review"
  | "testimony.decide"
  | "testimony.publish"
  | "media.manage"
  | "events.manage"
  | "news.write"
  | "news.edit"
  | "news.publish"
  | "magazine.manage"
  | "library.manage"
  | "prayer.moderate"
  | "lessons.manage"
  | "church.submit"
  | "church.review"
  | "teaching.write"
  | "teaching.publish"
  | "radio.manage"
  | "dashboard.view";

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super administrateur technique",
  comite: "Comité MSA",
  media: "Responsable média",
  editorial: "Équipe éditoriale centrale",
  responsable_eglise: "Responsable d'église locale",
  contributeur: "Contributeur",
};

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  // Le rôle technique ne donne PAS le droit de publier des contenus éditoriaux.
  super_admin: ["platform.configure", "users.manage", "dashboard.view", "testimony.submit"],
  comite: ["testimony.review", "testimony.decide", "testimony.publish", "prayer.moderate", "lessons.manage", "church.review", "teaching.write", "teaching.publish", "radio.manage", "dashboard.view", "testimony.submit"],
  media: ["media.manage", "events.manage", "radio.manage", "dashboard.view", "testimony.submit"],
  editorial: ["lessons.manage", "news.write", "news.edit", "news.publish", "magazine.manage", "library.manage", "teaching.write", "dashboard.view", "testimony.submit"],
  responsable_eglise: ["church.submit", "testimony.submit"],
  contributeur: ["testimony.submit"],
};

/** Sous-rôles éditoriaux (§8.4) : rédacteur < éditeur < responsable de publication. */
export type EditorialLevel = "redacteur" | "editeur" | "responsable";

export function editorialCan(level: EditorialLevel, action: "write" | "edit" | "publish"): boolean {
  if (action === "write") return true;
  if (action === "edit") return level !== "redacteur";
  return level === "responsable";
}

export function can(roles: Role[], permission: Permission): boolean {
  return roles.some((r) => ROLE_PERMISSIONS[r]?.includes(permission));
}

export const STATUS_LABELS: Record<TestimonyStatus, string> = {
  brouillon: "Brouillon",
  soumis: "Soumis",
  en_verification: "En cours de vérification",
  complement_demande: "Complément demandé",
  en_attente_decision: "En attente de décision",
  valide: "Validé",
  publie: "Publié",
  rejete: "Rejeté",
  archive: "Archivé",
};

type Transition = { to: TestimonyStatus; permission: Permission | "owner" };

/** Machine à états du workflow des témoignages (§16.3). */
export const TRANSITIONS: Record<TestimonyStatus, Transition[]> = {
  brouillon: [{ to: "soumis", permission: "owner" }],
  soumis: [
    { to: "en_verification", permission: "testimony.review" },
    { to: "rejete", permission: "testimony.decide" },
  ],
  en_verification: [
    { to: "complement_demande", permission: "testimony.review" },
    { to: "en_attente_decision", permission: "testimony.review" },
    { to: "rejete", permission: "testimony.decide" },
  ],
  complement_demande: [{ to: "soumis", permission: "owner" }],
  en_attente_decision: [
    { to: "valide", permission: "testimony.decide" },
    { to: "rejete", permission: "testimony.decide" },
    { to: "en_verification", permission: "testimony.review" },
  ],
  valide: [{ to: "publie", permission: "testimony.publish" }],
  publie: [{ to: "archive", permission: "testimony.publish" }],
  rejete: [{ to: "archive", permission: "testimony.decide" }],
  archive: [],
};

export function canTransition(
  from: TestimonyStatus,
  to: TestimonyStatus,
  actor: { roles: Role[]; isOwner: boolean },
): boolean {
  return TRANSITIONS[from].some(
    (t) => t.to === to && (t.permission === "owner" ? actor.isOwner : can(actor.roles, t.permission)),
  );
}

export function nextStatuses(from: TestimonyStatus, actor: { roles: Role[]; isOwner: boolean }): TestimonyStatus[] {
  return TRANSITIONS[from].filter((t) => canTransition(from, t.to, actor)).map((t) => t.to);
}
