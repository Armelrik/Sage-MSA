import "server-only";
// Validation et enregistrement d'un témoignage (site et application mobile).
import { z } from "zod";
import type { Session } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { submitTestimony } from "@/lib/data";
import { findBook } from "@/lib/bible/books";
import { parseTimecode, detectPlatform } from "@/lib/video";

const verse = z.object({
  ref: z.string().min(3),
  version: z.string().default("lsg"),
  association: z.enum(["predication", "service_prophetique", "personnel", "priere", "a_posteriori", "autre"]),
  note: z.string().max(1000).optional(),
});

const schema = z.object({
  name: z.string().trim().min(2, "Nom requis").max(120),
  email: z.string().trim().email("E-mail invalide"),
  phone: z.string().trim().max(30).optional(),
  churchId: z.string().uuid("Église requise"),
  anonymous: z.boolean(),
  publicName: z.string().trim().max(80).default(""),
  eventId: z.string().uuid().optional().or(z.literal("")),
  eventDate: z.string().optional(),
  place: z.string().max(200).optional(),
  speakerId: z.string().uuid().optional().or(z.literal("")),
  title: z.string().trim().min(5, "Titre trop court").max(140),
  situation: z.string().trim().min(10, "Décrivez la situation initiale").max(5000),
  circonstances: z.string().trim().max(5000).default(""),
  deroulement: z.string().trim().min(10, "Décrivez le déroulement").max(8000),
  resultat: z.string().trim().min(10, "Décrivez le résultat constaté").max(5000),
  resultDate: z.string().optional(),
  categoryIds: z.array(z.string().uuid()).min(1, "Choisissez au moins une catégorie"),
  verses: z.array(verse).max(10),
  videoUrl: z.string().url("Lien vidéo invalide").optional().or(z.literal("")),
  videoStart: z.string().optional(),
  videoEnd: z.string().optional(),
  attachments: z.array(z.object({ id: z.string().uuid(), caption: z.string().max(200).optional() })).max(6, "6 fichiers maximum").default([]),
  consentPublication: z.literal(true, { message: "L'autorisation de publication est requise" }),
  consentMedia: z.boolean(),
  consentPrivacy: z.literal(true, { message: "Veuillez accepter la politique de confidentialité" }),
  asDraft: z.boolean().optional(),
  website: z.string().max(0).optional(), // pot de miel anti-spam
});

export type SubmitState = { ok: boolean; message: string; errors?: Record<string, string>; status?: string };

export async function processSubmission(raw: unknown, session: Session | null): Promise<SubmitState> {
  if (!session) return { ok: false, message: "Connectez-vous pour soumettre votre témoignage." };
  if (!can(session.roles, "testimony.submit")) return { ok: false, message: "Votre compte ne permet pas de soumettre un témoignage." };

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[i.path.join(".")] ??= i.message;
    return { ok: false, message: "Certaines informations sont à compléter.", errors };
  }
  const d = parsed.data;

  const verses = [];
  for (const [i, v] of d.verses.entries()) {
    const m = v.ref.trim().match(/^(.+?)\s+(\d+)\s*[:.]\s*(\d+)(?:\s*-\s*(\d+))?$/);
    const book = m && findBook(m[1]);
    if (!m || !book) return { ok: false, message: "Référence biblique invalide.", errors: { [`verses.${i}.ref`]: "Format attendu : Marc 5:34" } };
    verses.push({ book: book.osis, chapter: Number(m[2]), verseStart: Number(m[3]), verseEnd: m[4] ? Number(m[4]) : undefined, version: v.version, association: v.association, note: v.note });
  }

  let videoStart: number | undefined, videoEnd: number | undefined;
  if (d.videoUrl) {
    if (detectPlatform(d.videoUrl) === "autre") return { ok: false, message: "Plateforme vidéo non prise en charge.", errors: { videoUrl: "YouTube ou Facebook" } };
    videoStart = d.videoStart ? parseTimecode(d.videoStart) ?? undefined : undefined;
    videoEnd = d.videoEnd ? parseTimecode(d.videoEnd) ?? undefined : undefined;
    if (videoStart !== undefined && videoEnd !== undefined && videoEnd <= videoStart)
      return { ok: false, message: "Minutage invalide.", errors: { videoEnd: "La fin doit suivre le début" } };
  }

  const res = await submitTestimony({
    ...d, eventId: d.eventId || undefined, speakerId: d.speakerId || undefined, phone: d.phone || undefined,
    publicName: d.anonymous ? "Anonyme" : d.publicName || d.name, verses, videoUrl: d.videoUrl || undefined, videoStart, videoEnd,
  }, session);

  return {
    ok: true,
    status: res.status,
    message: res.persisted
      ? res.status === "brouillon" ? "Brouillon enregistré. Vous pouvez le reprendre depuis Mon espace." : "Merci ! Votre témoignage a été transmis au comité MSA. Vous suivrez son statut dans Mon espace."
      : "Mode démonstration : la soumission est valide mais n'est pas enregistrée (aucune base Neon configurée).",
  };
}
