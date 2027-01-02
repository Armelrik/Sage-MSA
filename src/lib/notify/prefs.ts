import { z } from "zod";

export const NOTIF_TYPES = [
  ["direct", "Cultes en direct", true],
  ["temoignage", "Nouveaux témoignages", true],
  ["extrait", "Nouveaux extraits", true],
  ["news", "Actualités du réseau", true],
  ["programme", "Programmes", true],
  ["bdm", "BTB Mag", true],
  ["sophos", "Bibliothèque Sophos", true],
  ["priere", "On prie pour mes sujets de prière", true],
  ["lecon", "Question de la semaine (Leçons du culte)", true],
  ["lecon_vote", "Votes pour mes réponses", true],
  ["rappel_programme", "Rappels des programmes où je suis inscrit", true],
  ["plan_lecture", "Rappels de plan de lecture", true],
  ["meditation", "Rappel quotidien de méditation", false],
  ["memorisation", "Rappels de mémorisation", false],
] as const;

export type NotifCode = (typeof NOTIF_TYPES)[number][0];
export type ChannelPrefs = { inApp: boolean; push: boolean; email: boolean };
export type NotifPrefs = { churchId: string | null; types: Record<string, ChannelPrefs> };

/** Types envoyés sur le téléphone par défaut (tant que le membre ne les coupe pas). */
export const DEFAULT_PUSH: readonly string[] = ["direct"];

/** Types pour lesquels l'utilisateur peut restreindre à une église. */
export const CHURCH_SCOPED: readonly string[] = ["temoignage", "programme"];

export function defaultChannel(code: string): ChannelPrefs {
  const t = NOTIF_TYPES.find(([c]) => c === code);
  return { inApp: t ? t[2] : true, push: DEFAULT_PUSH.includes(code), email: false };
}

const channel = z.object({ inApp: z.boolean(), push: z.boolean(), email: z.boolean() });
export const prefsSchema = z.object({
  churchId: z.string().uuid().nullable(),
  types: z.record(z.enum(NOTIF_TYPES.map(([c]) => c) as [NotifCode, ...NotifCode[]]), channel),
});
