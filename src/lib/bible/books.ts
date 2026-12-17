// Référentiel canonique des 66 livres (protestant). Les codes OSIS servent
// d'identifiant stable, indépendant de la traduction.

export type BibleBook = {
  osis: string;
  slug: string;
  name: string;
  abbr: string;
  chapters: number;
  testament: "AT" | "NT";
  /** Numéro canonique 1-66 (utile pour les API et l'import). */
  order: number;
  aliases?: string[];
};

const raw: [string, string, string, string, number, string[]?][] = [
  ["Gen", "genese", "Genèse", "Gn", 50],
  ["Exod", "exode", "Exode", "Ex", 40],
  ["Lev", "levitique", "Lévitique", "Lv", 27],
  ["Num", "nombres", "Nombres", "Nb", 36],
  ["Deut", "deuteronome", "Deutéronome", "Dt", 34],
  ["Josh", "josue", "Josué", "Jos", 24],
  ["Judg", "juges", "Juges", "Jg", 21],
  ["Ruth", "ruth", "Ruth", "Rt", 4],
  ["1Sam", "1-samuel", "1 Samuel", "1 S", 31, ["1sa", "1 sam"]],
  ["2Sam", "2-samuel", "2 Samuel", "2 S", 24, ["2sa", "2 sam"]],
  ["1Kgs", "1-rois", "1 Rois", "1 R", 22],
  ["2Kgs", "2-rois", "2 Rois", "2 R", 25],
  ["1Chr", "1-chroniques", "1 Chroniques", "1 Ch", 29],
  ["2Chr", "2-chroniques", "2 Chroniques", "2 Ch", 36],
  ["Ezra", "esdras", "Esdras", "Esd", 10],
  ["Neh", "nehemie", "Néhémie", "Né", 13],
  ["Esth", "esther", "Esther", "Est", 10],
  ["Job", "job", "Job", "Jb", 42],
  ["Ps", "psaumes", "Psaumes", "Ps", 150, ["psaume"]],
  ["Prov", "proverbes", "Proverbes", "Pr", 31],
  ["Eccl", "ecclesiaste", "Ecclésiaste", "Ec", 12],
  ["Song", "cantique-des-cantiques", "Cantique des cantiques", "Ct", 8, ["cantique"]],
  ["Isa", "esaie", "Ésaïe", "És", 66, ["isaie", "es"]],
  ["Jer", "jeremie", "Jérémie", "Jr", 52],
  ["Lam", "lamentations", "Lamentations", "Lm", 5],
  ["Ezek", "ezechiel", "Ézéchiel", "Éz", 48],
  ["Dan", "daniel", "Daniel", "Dn", 12],
  ["Hos", "osee", "Osée", "Os", 14],
  ["Joel", "joel", "Joël", "Jl", 3],
  ["Amos", "amos", "Amos", "Am", 9],
  ["Obad", "abdias", "Abdias", "Ab", 1],
  ["Jonah", "jonas", "Jonas", "Jon", 4],
  ["Mic", "michee", "Michée", "Mi", 7],
  ["Nah", "nahum", "Nahum", "Na", 3],
  ["Hab", "habakuk", "Habakuk", "Ha", 3],
  ["Zeph", "sophonie", "Sophonie", "So", 3],
  ["Hag", "aggee", "Aggée", "Ag", 2],
  ["Zech", "zacharie", "Zacharie", "Za", 14],
  ["Mal", "malachie", "Malachie", "Ml", 4],
  ["Matt", "matthieu", "Matthieu", "Mt", 28],
  ["Mark", "marc", "Marc", "Mc", 16],
  ["Luke", "luc", "Luc", "Lc", 24],
  ["John", "jean", "Jean", "Jn", 21],
  ["Acts", "actes", "Actes", "Ac", 28],
  ["Rom", "romains", "Romains", "Rm", 16],
  ["1Cor", "1-corinthiens", "1 Corinthiens", "1 Co", 16],
  ["2Cor", "2-corinthiens", "2 Corinthiens", "2 Co", 13],
  ["Gal", "galates", "Galates", "Ga", 6],
  ["Eph", "ephesiens", "Éphésiens", "Ep", 6],
  ["Phil", "philippiens", "Philippiens", "Ph", 4],
  ["Col", "colossiens", "Colossiens", "Col", 4],
  ["1Thess", "1-thessaloniciens", "1 Thessaloniciens", "1 Th", 5],
  ["2Thess", "2-thessaloniciens", "2 Thessaloniciens", "2 Th", 3],
  ["1Tim", "1-timothee", "1 Timothée", "1 Tm", 6],
  ["2Tim", "2-timothee", "2 Timothée", "2 Tm", 4],
  ["Titus", "tite", "Tite", "Tt", 3],
  ["Phlm", "philemon", "Philémon", "Phm", 1],
  ["Heb", "hebreux", "Hébreux", "He", 13],
  ["Jas", "jacques", "Jacques", "Jc", 5],
  ["1Pet", "1-pierre", "1 Pierre", "1 P", 5],
  ["2Pet", "2-pierre", "2 Pierre", "2 P", 3],
  ["1John", "1-jean", "1 Jean", "1 Jn", 5],
  ["2John", "2-jean", "2 Jean", "2 Jn", 1],
  ["3John", "3-jean", "3 Jean", "3 Jn", 1],
  ["Jude", "jude", "Jude", "Jd", 1],
  ["Rev", "apocalypse", "Apocalypse", "Ap", 22],
];

export const BOOKS: BibleBook[] = raw.map(([osis, slug, name, abbr, chapters, aliases], i) => ({
  osis,
  slug,
  name,
  abbr,
  chapters,
  aliases,
  order: i + 1,
  testament: i < 39 ? "AT" : "NT",
}));

const byOsis = new Map(BOOKS.map((b) => [b.osis, b]));
const bySlug = new Map(BOOKS.map((b) => [b.slug, b]));

export function bookByOsis(osis: string): BibleBook | undefined {
  return byOsis.get(osis);
}

export function bookBySlug(slug: string): BibleBook | undefined {
  return bySlug.get(slug);
}

/** Normalise un nom de livre saisi librement : « Ésaïe », « esaie », « 1 Sam »… */
export function normalizeBookName(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[.\s-]+/g, " ")
    .trim();
}

const lookup = new Map<string, BibleBook>();
for (const b of BOOKS) {
  for (const key of [b.name, b.abbr, b.slug, b.osis, ...(b.aliases ?? [])]) {
    lookup.set(normalizeBookName(key), b);
  }
}

export function findBook(input: string): BibleBook | undefined {
  return lookup.get(normalizeBookName(input));
}
