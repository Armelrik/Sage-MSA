// Types et libellés de l'espace des églises locales, utilisables côté client.

export type Submission = {
  id: string; churchId: string; church: string; kind: "programme" | "annonce"; status: "soumis" | "publie" | "refuse" | "retire";
  title: string; subtitle: string; body: string; eventType: string | null; startsAt: string | null; endsAt: string | null;
  venue: string; city: string; submittedBy: string | null; reviewNote: string; reviewedAt: string | null; createdAt: string;
  eventSlug: string | null; newsSlug: string | null;
};

export const SUBMISSION_STATUS: Record<Submission["status"], string> = {
  soumis: "En attente du comité", publie: "Publiée", refuse: "Non retenue", retire: "Retirée",
};
