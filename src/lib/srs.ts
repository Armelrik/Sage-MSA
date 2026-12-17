// Répétition espacée (§7.4) inspirée de SM-2 : un verset difficile revient
// plus souvent qu'un verset maîtrisé. Les intervalles sont configurables.

export type MasteryLevel = "nouveau" | "apprentissage" | "a_reviser" | "maitrise";

export type CardState = {
  ease: number; // facteur de facilité, ≥ 1.3
  intervalDays: number;
  repetitions: number; // réussites consécutives
  lapses: number;
  dueAt: string; // ISO
  level: MasteryLevel;
};

export type SrsConfig = {
  firstIntervals: [number, number]; // jours après la 1re et la 2e réussite
  minEase: number;
  masteredAfterDays: number; // intervalle à partir duquel le verset est « maîtrisé »
  maxIntervalDays: number;
};

export const DEFAULT_SRS: SrsConfig = {
  firstIntervals: [1, 3],
  minEase: 1.3,
  masteredAfterDays: 21,
  maxIntervalDays: 180,
};

/** Note de 0 à 5 : 0-2 échec, 3 difficile, 4 correct, 5 facile. */
export type Grade = 0 | 1 | 2 | 3 | 4 | 5;

export function newCard(now = new Date()): CardState {
  return { ease: 2.5, intervalDays: 0, repetitions: 0, lapses: 0, dueAt: now.toISOString(), level: "nouveau" };
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

export function review(card: CardState, grade: Grade, now = new Date(), cfg: SrsConfig = DEFAULT_SRS): CardState {
  let { ease, intervalDays, repetitions, lapses } = card;

  if (grade < 3) {
    repetitions = 0;
    lapses += 1;
    intervalDays = 0; // revient dans la même session / le jour même
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = cfg.firstIntervals[0];
    else if (repetitions === 2) intervalDays = cfg.firstIntervals[1];
    else intervalDays = Math.round(intervalDays * ease);
    intervalDays = Math.min(intervalDays, cfg.maxIntervalDays);
  }

  ease = Math.max(cfg.minEase, ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));

  let level: MasteryLevel;
  if (repetitions === 0) level = lapses > 0 ? "a_reviser" : "nouveau";
  else if (intervalDays >= cfg.masteredAfterDays) level = "maitrise";
  else level = "apprentissage";

  const due = grade < 3 ? addDays(now, 0) : addDays(now, intervalDays);
  return { ease: Number(ease.toFixed(2)), intervalDays, repetitions, lapses, dueAt: due.toISOString(), level };
}

export function isDue(card: CardState, now = new Date()): boolean {
  return new Date(card.dueAt).getTime() <= now.getTime();
}

export const LEVEL_LABELS: Record<MasteryLevel, string> = {
  nouveau: "Nouveau",
  apprentissage: "En apprentissage",
  a_reviser: "À réviser",
  maitrise: "Maîtrisé",
};

// --- Exercices de mémorisation -------------------------------------------

/** Masque environ `ratio` des mots significatifs, de façon déterministe (graine). */
export function maskWords(text: string, ratio: number, seed = 1): { tokens: string[]; hidden: number[] } {
  const tokens = text.split(/(\s+)/);
  const candidates = tokens
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => /[\p{L}]{3,}/u.test(t));
  let s = seed;
  const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const count = Math.max(1, Math.round(candidates.length * ratio));
  const shuffled = [...candidates].sort(() => rand() - 0.5);
  const hidden = shuffled.slice(0, count).map((c) => c.i).sort((a, b) => a - b);
  return { tokens, hidden };
}

export function normalizeWord(w: string): string {
  return w
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}']/gu, "")
    .toLowerCase();
}

/** Score de reconstitution : proportion de mots corrects dans l'ordre. */
export function recallScore(expected: string, answer: string): number {
  const a = expected.split(/\s+/).map(normalizeWord).filter(Boolean);
  const b = answer.split(/\s+/).map(normalizeWord).filter(Boolean);
  if (!a.length) return 0;
  // plus longue sous-séquence commune
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[a.length][b.length] / Math.max(a.length, b.length);
}

export function scoreToGrade(score: number): Grade {
  if (score >= 0.98) return 5;
  if (score >= 0.9) return 4;
  if (score >= 0.75) return 3;
  if (score >= 0.5) return 2;
  return 1;
}
