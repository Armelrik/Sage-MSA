// Libellés partagés (site public et administration).
export const CLIP_KIND_LABELS: Record<string, string> = {
  predication: "Prédication", service_prophetique: "Service prophétique", enseignement: "Enseignement", priere: "Prière",
  exhortation: "Exhortation", moment_fort: "Moment fort", temoignage_video: "Témoignage vidéo", conference: "Conférence",
};
export const EVENT_TYPE_LABELS: Record<string, string> = {
  culte: "Culte", veillee: "Veillée", convention: "Convention", conference: "Conférence", seminaire: "Séminaire", retraite: "Retraite",
  service_prophetique: "Service prophétique", invitation_exterieure: "Invitation extérieure", autre: "Autre",
};
export const EVENT_STATUS_LABELS: Record<string, string> = { annonce: "Annoncé", en_cours: "En cours", termine: "Terminé", annule: "Annulé" };
export const toOptions = (m: Record<string, string>) => Object.entries(m).map(([value, label]) => ({ value, label }));
export const BOOK_FORMAT_LABELS: Record<string, string> = { papier: "Livre papier", numerique: "Numérique", audio: "Livre audio" };
export const PRAYER_CATEGORY_LABELS: Record<string, string> = {
  sante: "Santé", famille: "Famille", travail: "Travail", finances: "Finances", etudes: "Études",
  spirituel: "Vie spirituelle", delivrance: "Délivrance", autre: "Autre",
};
