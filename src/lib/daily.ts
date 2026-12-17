import type { VerseRef } from "@/lib/types";

// Verset et méditation du jour : rotation déterministe selon la date
// (fuseau d'Abidjan, GMT). Tous les passages existent dans l'échantillon
// intégré, donc la rotation fonctionne aussi sans base de données.
const ROTATION: VerseRef[] = [
  { book: "Phil", chapter: 4, verseStart: 13 },
  { book: "Ps", chapter: 23, verseStart: 1 },
  { book: "John", chapter: 3, verseStart: 16 },
  { book: "Rom", chapter: 8, verseStart: 28 },
  { book: "Jer", chapter: 29, verseStart: 11 },
  { book: "Isa", chapter: 43, verseStart: 19 },
  { book: "Heb", chapter: 4, verseStart: 16 },
  { book: "Ps", chapter: 34, verseStart: 19 },
  { book: "John", chapter: 11, verseStart: 25 },
  { book: "Phil", chapter: 4, verseStart: 6, verseEnd: 7 },
  { book: "Mark", chapter: 5, verseStart: 34 },
  { book: "Isa", chapter: 43, verseStart: 2 },
  { book: "Heb", chapter: 4, verseStart: 12 },
  { book: "Phil", chapter: 4, verseStart: 19 },
  { book: "1Sam", chapter: 1, verseStart: 27 },
  { book: "John", chapter: 11, verseStart: 40 },
  { book: "Ps", chapter: 23, verseStart: 4 },
  { book: "Isa", chapter: 43, verseStart: 1 },
];

export function dayIndex(date = new Date()): number {
  return Math.floor(date.getTime() / 86_400_000);
}

export function todayIso(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function verseOfDay(date = new Date()): VerseRef {
  return ROTATION[dayIndex(date) % ROTATION.length];
}

/** La méditation du jour suit un autre pas de rotation que le verset du jour. */
export function meditationOfDay(date = new Date()): VerseRef {
  return ROTATION[(dayIndex(date) * 7 + 5) % ROTATION.length];
}
