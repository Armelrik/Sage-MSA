// Textes bibliques.
//
// - Louis Segond 1910 : domaine public. Un échantillon de passages est intégré
//   pour la démonstration ; le texte intégral s'importe dans Neon avec
//   `npm run bible:import` (table bible_verses).
// - Les traductions protégées (NEG, Segond 21…) ne sont activées qu'une fois
//   la licence obtenue : elles sont déclarées ici avec `licensed: false`.

export type BibleVersion = {
  code: string;
  name: string;
  short: string;
  year?: number;
  license: string;
  licensed: boolean;
  isDefault?: boolean;
};

export const VERSIONS: BibleVersion[] = [
  { code: "lsg", name: "Louis Segond 1910", short: "LSG", year: 1910, license: "Domaine public", licensed: true, isDefault: true },
  { code: "martin", name: "David Martin 1744", short: "MAR", year: 1744, license: "Domaine public", licensed: true },
  { code: "darby", name: "Darby 1885", short: "DBY", year: 1885, license: "Domaine public", licensed: true },
  { code: "kjf", name: "King James Française", short: "KJF", license: "Licence fournie par MSA (corpus Berea)", licensed: true },
  { code: "neg", name: "Nouvelle Édition de Genève 1979", short: "NEG", year: 1979, license: "Licence Société Biblique de Genève requise", licensed: false },
  { code: "s21", name: "Segond 21", short: "S21", year: 2007, license: "Licence Société Biblique de Genève requise", licensed: false },
];

export const DEFAULT_VERSION = "lsg";

export function versionByCode(code?: string | null): BibleVersion {
  return VERSIONS.find((v) => v.code === code && v.licensed) ?? VERSIONS[0];
}

type ChapterText = Record<number, string>;
/** version → livre OSIS → chapitre → verset → texte */
type Corpus = Record<string, Record<string, Record<number, ChapterText>>>;

const LSG: Record<string, Record<number, ChapterText>> = {
  "1Sam": {
    1: {
      27: "C'était pour cet enfant que je priais, et l'Éternel a exaucé la prière que je lui adressais.",
    },
  },
  Ps: {
    23: {
      1: "Cantique de David. L'Éternel est mon berger: je ne manquerai de rien.",
      2: "Il me fait reposer dans de verts pâturages, Il me dirige près des eaux paisibles.",
      3: "Il restaure mon âme, Il me conduit dans les sentiers de la justice, À cause de son nom.",
      4: "Quand je marche dans la vallée de l'ombre de la mort, Je ne crains aucun mal, car tu es avec moi: Ta houlette et ton bâton me rassurent.",
      5: "Tu dresses devant moi une table, En face de mes adversaires; Tu oins d'huile ma tête, Et ma coupe déborde.",
      6: "Oui, le bonheur et la grâce m'accompagneront Tous les jours de ma vie, Et j'habiterai dans la maison de l'Éternel Jusqu'à la fin de mes jours.",
    },
    34: {
      19: "L'Éternel est près de ceux qui ont le coeur brisé, Et il sauve ceux qui ont l'esprit dans l'abattement.",
    },
  },
  Isa: {
    43: {
      1: "Ainsi parle maintenant l'Éternel, qui t'a créé, ô Jacob! Celui qui t'a formé, ô Israël! Ne crains rien, car je te rachète, Je t'appelle par ton nom: tu es à moi!",
      2: "Si tu traverses les eaux, je serai avec toi; Et les fleuves, ils ne te submergeront point; Si tu marches dans le feu, tu ne te brûleras pas, Et la flamme ne t'embrasera pas.",
      18: "Ne pensez plus aux événements passés, Et ne considérez plus ce qui est ancien.",
      19: "Voici, je vais faire une chose nouvelle, sur le point d'arriver: Ne la connaîtrez-vous pas? Je mettrai un chemin dans le désert, Et des fleuves dans la solitude.",
    },
  },
  Jer: {
    29: {
      11: "Car je connais les projets que j'ai formés sur vous, dit l'Éternel, projets de paix et non de malheur, afin de vous donner un avenir et de l'espérance.",
    },
  },
  Mark: {
    5: {
      25: "Or, il y avait une femme atteinte d'une perte de sang depuis douze ans.",
      26: "Elle avait beaucoup souffert entre les mains de plusieurs médecins, elle avait dépensé tout ce qu'elle possédait, et elle n'avait éprouvé aucun soulagement, mais était allée plutôt en empirant.",
      27: "Ayant entendu parler de Jésus, elle vint dans la foule par derrière, et toucha son vêtement.",
      28: "Car elle disait: Si je puis seulement toucher ses vêtements, je serai guérie.",
      29: "Au même instant la perte de sang s'arrêta, et elle sentit dans son corps qu'elle était guérie de son mal.",
      30: "Jésus connut aussitôt en lui-même qu'une force était sortie de lui; et, se retournant au milieu de la foule, il dit: Qui a touché mes vêtements?",
      31: "Ses disciples lui dirent: Tu vois la foule qui te presse, et tu dis: Qui m'a touché?",
      32: "Et il regardait autour de lui, pour voir celle qui avait fait cela.",
      33: "La femme, effrayée et tremblante, sachant ce qui s'était passé en elle, vint se jeter à ses pieds, et lui dit toute la vérité.",
      34: "Mais Jésus lui dit: Ma fille, ta foi t'a sauvée; va en paix, et sois guérie de ton mal.",
    },
  },
  John: {
    3: {
      16: "Car Dieu a tant aimé le monde qu'il a donné son Fils unique, afin que quiconque croit en lui ne périsse point, mais qu'il ait la vie éternelle.",
    },
    11: {
      25: "Jésus lui dit: Je suis la résurrection et la vie. Celui qui croit en moi vivra, quand même il serait mort;",
      26: "et quiconque vit et croit en moi ne mourra jamais. Crois-tu cela?",
      27: "Elle lui dit: Oui, Seigneur, je crois que tu es le Christ, le Fils de Dieu, qui devait venir dans le monde.",
      35: "Jésus pleura.",
      38: "Jésus frémissant de nouveau en lui-même, se rendit au sépulcre. C'était une grotte, et une pierre était placée devant.",
      39: "Jésus dit: Ôtez la pierre. Marthe, la soeur du mort, lui dit: Seigneur, il sent déjà, car il y a quatre jours qu'il est là.",
      40: "Jésus lui dit: Ne t'ai-je pas dit que, si tu crois, tu verras la gloire de Dieu?",
      41: "Ils ôtèrent donc la pierre. Et Jésus leva les yeux en haut, et dit: Père, je te rends grâces de ce que tu m'as exaucé.",
      42: "Pour moi, je savais que tu m'exauces toujours; mais j'ai parlé à cause de la foule qui m'entoure, afin qu'ils croient que c'est toi qui m'as envoyé.",
      43: "Ayant dit cela, il cria d'une voix forte: Lazare, sors!",
      44: "Et le mort sortit, les pieds et les mains liés de bandes, et le visage enveloppé d'un linge. Jésus leur dit: Déliez-le, et laissez-le aller.",
    },
  },
  Rom: {
    8: {
      28: "Nous savons, du reste, que toutes choses concourent au bien de ceux qui aiment Dieu, de ceux qui sont appelés selon son dessein.",
    },
  },
  Phil: {
    4: {
      4: "Réjouissez-vous toujours dans le Seigneur; je le répète, réjouissez-vous.",
      5: "Que votre douceur soit connue de tous les hommes. Le Seigneur est proche.",
      6: "Ne vous inquiétez de rien; mais en toute chose faites connaître vos besoins à Dieu par des prières et des supplications, avec des actions de grâces.",
      7: "Et la paix de Dieu, qui surpasse toute intelligence, gardera vos coeurs et vos pensées en Jésus-Christ.",
      11: "Ce n'est pas en vue de mes besoins que je dis cela, car j'ai appris à être content de l'état où je me trouve.",
      12: "Je sais vivre dans l'humiliation, et je sais vivre dans l'abondance. En tout et partout j'ai appris à être rassasié et à avoir faim, à être dans l'abondance et à être dans la disette.",
      13: "Je puis tout par celui qui me fortifie.",
      19: "Et mon Dieu pourvoira à tous vos besoins selon sa richesse, avec gloire, en Jésus-Christ.",
    },
  },
  Heb: {
    4: {
      12: "Car la parole de Dieu est vivante et efficace, plus tranchante qu'une épée quelconque à deux tranchants, pénétrante jusqu'à partager âme et esprit, jointures et moelles; elle juge les sentiments et les pensées du coeur.",
      13: "Nulle créature n'est cachée devant lui, mais tout est à nu et à découvert aux yeux de celui à qui nous devons rendre compte.",
      14: "Ainsi, puisque nous avons un grand souverain sacrificateur qui a traversé les cieux, Jésus, le Fils de Dieu, demeurons fermes dans la foi que nous professons.",
      15: "Car nous n'avons pas un souverain sacrificateur qui ne puisse compatir à nos faiblesses; au contraire, il a été tenté comme nous en toutes choses, sans commettre de péché.",
      16: "Approchons-nous donc avec assurance du trône de la grâce, afin d'obtenir miséricorde et de trouver grâce, pour être secourus dans nos besoins.",
    },
  },
};

const CORPUS: Corpus = { lsg: LSG };

export type VerseLine = { verse: number; text: string };

/** Versets disponibles d'un chapitre dans une traduction (démo intégrée). */
export function getChapterSample(version: string, book: string, chapter: number): VerseLine[] {
  const ch = CORPUS[version]?.[book]?.[chapter];
  if (!ch) return [];
  return Object.entries(ch)
    .map(([v, text]) => ({ verse: Number(v), text }))
    .sort((a, b) => a.verse - b.verse);
}

export function getVerseTextSample(version: string, book: string, chapter: number, from: number, to?: number): string | null {
  const lines = getChapterSample(version, book, chapter).filter((l) => l.verse >= from && l.verse <= (to ?? from));
  return lines.length ? lines.map((l) => l.text).join(" ") : null;
}

/** Chapitres pour lesquels un échantillon intégré existe (navigation de démo). */
export function sampleChapters(): { book: string; chapter: number }[] {
  return Object.entries(LSG).flatMap(([book, chs]) => Object.keys(chs).map((c) => ({ book, chapter: Number(c) })));
}
