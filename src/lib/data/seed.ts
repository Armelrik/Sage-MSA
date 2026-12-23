// Données de démonstration. Elles alimentent le site tant que DATABASE_URL
// n'est pas défini, et servent de base au script `npm run db:seed`.
//
// Les programmes et extraits reprennent les affiches officielles fournies.
// Les témoignages sont des EXEMPLES FICTIFS destinés à illustrer la mise en
// page : ils doivent être remplacés par les témoignages validés du comité.

import type {
  Book,
  AppNotification,
  Category,
  Church,
  MagazineIssue,
  MsaEvent,
  NewsArticle,
  ReadingPlan,
  Speaker,
  Testimony,
  VideoClip,
} from "@/lib/types";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const CHURCHES: Church[] = [
  { id: id(101), slug: "abidjan", name: "MSA Abidjan", country: "Côte d'Ivoire", city: "Abidjan", isMain: true, description: "Église principale du réseau — Angré 7e tranche, salle Orxane Event." },
  { id: id(102), slug: "paris", name: "MSA Paris", country: "France", city: "Paris", description: "Assemblée MSA en Île-de-France." },
  { id: id(103), slug: "ouagadougou", name: "MSA Ouagadougou", country: "Burkina Faso", city: "Ouagadougou", description: "Assemblée MSA au Burkina Faso." },
  { id: id(104), slug: "douala", name: "MSA Douala", country: "Cameroun", city: "Douala", description: "Assemblée MSA au Cameroun." },
  { id: id(105), slug: "maroc", name: "MSA Maroc", country: "Maroc", city: "Casablanca", description: "Assemblée MSA au Maroc." },
  { id: id(106), slug: "amerique-du-nord", name: "MSA Amérique du Nord", country: "Canada / États-Unis", city: "Montréal", description: "Assemblée MSA en Amérique du Nord." },
];

export const SPEAKERS: Speaker[] = [
  {
    id: id(201),
    slug: "jacques-amessan",
    name: "Pasteur Jacques Amessan",
    role: "Pasteur principal",
    ministry: "Maison de Sagesse et d'Adoration",
    country: "Côte d'Ivoire",
    bio: "Pasteur de la Maison de Sagesse et d'Adoration, il conduit les Soirées de Vérités Profondes, les cultes mensuels et les temps de jeûne et de prière du ministère, en présentiel à Angré et en direct sur TikTok et YouTube.",
    photo: "/images/intervenants/jacques-amessan.jpg",
  },
  {
    id: id(202),
    slug: "severin",
    name: "Pasteur Séverin",
    role: "Pasteur invité",
    ministry: "Ministère invité",
    country: "Côte d'Ivoire",
    bio: "Intervenant invité lors de la Soirée de Vérités Profondes du 25 août 2026.",
  },
  {
    id: id(203),
    slug: "tpm",
    name: "TPM — Temple des Prophètes Musiciens",
    role: "Groupe de louange",
    ministry: "Temple des Prophètes Musiciens",
    country: "Côte d'Ivoire",
    bio: "Groupe de louange invité pour le culte unique de louange et d'adoration du 30 août 2026.",
  },
];

const JA = SPEAKERS[0].id;
const ABJ = CHURCHES[0].id;
const VENUE = "Angré 7e tranche, salle Orxane Event";

export const EVENTS: MsaEvent[] = [
  {
    id: id(301), slug: "pieces-presence-de-dieu-2", name: "Les pièces de la présence de Dieu — Partie 2",
    series: "Soirée de Vérités Profondes", theme: "Les pièces de la présence de Dieu (Partie 2)", type: "veillee",
    description: "Soirée d'enseignement et d'adoration consacrée à la présence de Dieu.",
    startsAt: "2026-12-15T18:30:00Z", endsAt: "2026-12-15T21:00:00Z", city: "Abidjan", country: "Côte d'Ivoire", venue: VENUE,
    churchId: ABJ, speakerIds: [JA], poster: "/images/programmes/verites-profondes-presence.jpg", status: "termine",
  },
  {
    id: id(302), slug: "cultes-novembre-1-rois", name: "Cultes de Novembre — Découvrir Christ dans le livre de 1 Rois",
    series: "Cultes de Novembre", theme: "Découvrir Christ dans le livre de 1 Rois", type: "culte",
    description: "Chaque dimanche de novembre, deux cultes en présentiel et en ligne sur les pages Maison de Sagesse et d'Adoration. 1er culte 07:45–09:45 GMT, 2e culte 10:00–12:00 GMT.",
    startsAt: "2026-11-01T07:45:00Z", endsAt: "2026-11-29T12:00:00Z", city: "Abidjan", country: "Côte d'Ivoire", venue: VENUE,
    churchId: ABJ, speakerIds: [JA], poster: "/images/programmes/cultes-novembre-1-rois.jpg", status: "termine",
    sessions: ["01", "08", "15", "22", "29"].map((d) => ({ date: `2026-11-${d}`, label: `Dimanche ${Number(d)} novembre` })),
  },
  {
    id: id(303), slug: "3-nuits-re-apprendre-a-chercher-dieu", name: "3 jours de jeûne & 3 soirées de prière",
    series: "Jeûne et prière", theme: "03 nuits pour re-apprendre à chercher Dieu", type: "veillee",
    description: "Trois jours de jeûne et trois soirées de prière, en direct sur la page TikTok Jacques Amessan et la page YouTube Maison de Sagesse et d'Adoration.",
    startsAt: "2026-09-14T18:30:00Z", endsAt: "2026-09-16T21:00:00Z", city: "Abidjan", country: "Côte d'Ivoire", venue: VENUE,
    churchId: ABJ, speakerIds: [JA], poster: "/images/programmes/jeune-3-nuits.jpg", status: "termine",
    sessions: [{ date: "2026-09-14", label: "Lundi 14" }, { date: "2026-09-15", label: "Mardi 15" }, { date: "2026-09-16", label: "Mercredi 16" }],
  },
  {
    id: id(304), slug: "onction-prophetique-sauve-des-vies", name: "L'onction prophétique sauve des vies",
    series: "Soirée de Vérités Profondes", theme: "L'onction prophétique sauve des vies", type: "service_prophetique",
    description: "Deux soirées de Vérités Profondes, mardi 27 et mercredi 28 octobre 2026.",
    startsAt: "2026-10-27T18:30:00Z", endsAt: "2026-10-28T21:00:00Z", city: "Abidjan", country: "Côte d'Ivoire", venue: VENUE,
    churchId: ABJ, speakerIds: [JA], poster: "/images/extraits/onction-prophetique-2.jpg", status: "termine",
    sessions: [{ date: "2026-10-27", label: "Partie 1 — mardi 27" }, { date: "2026-10-28", label: "Partie 2 — mercredi 28" }],
  },
  {
    id: id(305), slug: "cultes-octobre-christ-ancien-testament", name: "Cultes d'Octobre — Re-découvrir Christ dans l'Ancien Testament",
    series: "Cultes d'Octobre", theme: "Re-découvrir Christ dans l'Ancien Testament", type: "culte",
    description: "Les dimanches 4, 11, 18 et 25 octobre 2026.",
    startsAt: "2026-10-04T07:45:00Z", endsAt: "2026-10-25T12:00:00Z", city: "Abidjan", country: "Côte d'Ivoire", venue: VENUE,
    churchId: ABJ, speakerIds: [JA], poster: "/images/extraits/redecouvrir-christ-at-1.jpg", status: "termine",
  },
  {
    id: id(306), slug: "cultes-septembre-connaissances", name: "Cultes de Septembre — Ce qui arrive à ceux qui ne renouvellent plus leurs connaissances",
    series: "Cultes de Septembre", type: "culte", description: "Les dimanches de septembre 2026 avec le Pasteur Jacques Amessan.",
    startsAt: "2026-09-06T07:45:00Z", endsAt: "2026-09-27T12:00:00Z", city: "Abidjan", country: "Côte d'Ivoire", venue: VENUE,
    churchId: ABJ, speakerIds: [JA], poster: "/images/extraits/renouveler-connaissances.jpg", status: "termine",
  },
  {
    id: id(307), slug: "louange-adoration-tpm", name: "Culte unique — Temps de louange & d'adoration avec TPM",
    type: "culte", description: "Culte unique de louange et d'adoration avec le Temple des Prophètes Musiciens.",
    startsAt: "2026-08-30T08:00:00Z", city: "Abidjan", country: "Côte d'Ivoire", venue: VENUE,
    churchId: ABJ, speakerIds: [JA, id(203)], poster: "/images/extraits/louange-adoration-tpm.jpg", status: "termine",
  },
  {
    id: id(308), slug: "verites-profondes-reveillon", name: "Soirée de Vérités Profondes — Veillée de fin d'année",
    series: "Soirée de Vérités Profondes", type: "veillee", description: "Programme annoncé : informations détaillées à venir.",
    startsAt: "2026-12-31T21:00:00Z", city: "Abidjan", country: "Côte d'Ivoire", venue: VENUE,
    churchId: ABJ, speakerIds: [JA], status: "annonce",
  },
  {
    id: id(309), slug: "cultes-janvier-2027", name: "Cultes de Janvier 2027",
    type: "culte", description: "Programme annoncé : thème communiqué prochainement.",
    startsAt: "2027-01-03T07:45:00Z", city: "Abidjan", country: "Côte d'Ivoire", venue: VENUE,
    churchId: ABJ, speakerIds: [JA], status: "annonce",
  },
];

export const CATEGORIES: Category[] = [
  ["guerison", "Guérison et santé"],
  ["delivrance", "Délivrance"],
  ["restauration-familiale", "Restauration familiale"],
  ["mariage", "Mariage et relations"],
  ["fecondite", "Grossesse et fécondité"],
  ["finances", "Restauration financière"],
  ["emploi", "Emploi et opportunités"],
  ["salut", "Conversion et salut"],
  ["transformation", "Transformation spirituelle"],
  ["protection", "Protection"],
  ["reconciliation", "Réconciliation"],
  ["autres", "Autres témoignages"],
].map(([slug, name], i) => ({ id: id(401 + i), slug, name }));

const cat = (slug: string) => CATEGORIES.find((c) => c.slug === slug)!.id;

const yt = (videoId: string) => `https://www.youtube.com/watch?v=${videoId}`;
// Les identifiants YouTube ci-dessous sont des emplacements à remplacer par
// les URL réelles des vidéos de la chaîne Maison de Sagesse et d'Adoration.
const PLACEHOLDER = "VIDEO_ID_A_RENSEIGNER";

export const CLIPS: VideoClip[] = [
  {
    id: id(513), slug: "pieces-presence-de-dieu-partie-2", title: "Les pièces de la présence de Dieu — Partie 2", kind: "predication",
    description: "Soirée de Vérités Profondes du mardi 15 décembre 2026, avec le Pasteur Jacques Amessan.", platform: "youtube",
    sourceUrl: yt("Rj9KAf_5dKY"), startSeconds: 0, isFullVideo: true, cover: "/images/programmes/verites-profondes-presence.jpg",
    eventId: id(301), speakerId: JA, churchId: ABJ, date: "2026-12-15", verses: [],
  },
  {
    id: id(501), slug: "onction-prophetique-partie-2", title: "L'onction prophétique sauve des vies — Partie 2", kind: "predication",
    description: "Soirée de Vérités Profondes du mercredi 28 octobre 2026.", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 0, fullDuration: "2:43:09", isFullVideo: true, cover: "/images/extraits/onction-prophetique-2.jpg",
    eventId: id(304), speakerId: JA, churchId: ABJ, date: "2026-10-28", verses: [{ book: "Isa", chapter: 43, verseStart: 18, verseEnd: 19 }],
  },
  {
    id: id(502), slug: "onction-prophetique-guerison-yeux", title: "Moment prophétique : « Tes yeux s'ouvrent »", kind: "service_prophetique",
    description: "Extrait du service prophétique de la Partie 2 auquel se rattache un témoignage de guérison.", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 2535, endSeconds: 2730, isFullVideo: false, cover: "/images/extraits/onction-prophetique-2.jpg",
    eventId: id(304), speakerId: JA, churchId: ABJ, date: "2026-10-28", verses: [{ book: "Mark", chapter: 5, verseStart: 34 }],
  },
  {
    id: id(503), slug: "onction-prophetique-partie-1", title: "L'onction prophétique sauve des vies", kind: "predication",
    description: "Soirée de Vérités Profondes du mardi 27 octobre 2026.", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 0, fullDuration: "2:57:00", isFullVideo: true, cover: "/images/extraits/onction-prophetique-1.jpg",
    eventId: id(304), speakerId: JA, churchId: ABJ, date: "2026-10-27", verses: [],
  },
  {
    id: id(504), slug: "christ-amen-ancien-testament", title: "Christ : l'Amen de l'Ancien Testament", kind: "predication",
    description: "Culte unique du dimanche 18 octobre 2026 (07:30 – 09:30 GMT).", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 0, fullDuration: "1:29:34", isFullVideo: true, cover: "/images/extraits/christ-amen-at.jpg",
    eventId: id(305), speakerId: JA, churchId: ABJ, date: "2026-10-18", verses: [],
  },
  {
    id: id(505), slug: "redecouvrir-christ-at-partie-2", title: "Re-découvrir Christ dans l'Ancien Testament — Partie 2", kind: "enseignement",
    description: "Cultes d'Octobre 2026.", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 0, fullDuration: "2:04:02", isFullVideo: true, cover: "/images/extraits/redecouvrir-christ-at-2.jpg",
    eventId: id(305), speakerId: JA, churchId: ABJ, date: "2026-10-11", verses: [],
  },
  {
    id: id(506), slug: "enfants-en-situation-de-handicap", title: "La place des enfants en situation de handicap dans le réveil d'une nation", kind: "enseignement",
    description: "Soirée de Vérités Profondes du mardi 6 octobre 2026.", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 0, fullDuration: "2:19:00", isFullVideo: true, cover: "/images/extraits/enfants-handicap.jpg",
    speakerId: JA, churchId: ABJ, date: "2026-10-06", verses: [],
  },
  {
    id: id(507), slug: "redecouvrir-christ-at", title: "Re-découvrir Christ dans l'Ancien Testament", kind: "enseignement",
    description: "Cultes d'Octobre 2026.", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 0, fullDuration: "2:09:47", isFullVideo: true, cover: "/images/extraits/redecouvrir-christ-at-1.jpg",
    eventId: id(305), speakerId: JA, churchId: ABJ, date: "2026-10-04", verses: [],
  },
  {
    id: id(508), slug: "renouveler-ses-connaissances", title: "Ce qui arrive à ceux qui ne renouvellent plus leurs connaissances", kind: "predication",
    description: "Cultes de Septembre 2026.", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 0, fullDuration: "1:52:29", isFullVideo: true, cover: "/images/extraits/renouveler-connaissances.jpg",
    eventId: id(306), speakerId: JA, churchId: ABJ, date: "2026-09-06", verses: [],
  },
  {
    id: id(509), slug: "la-sagesse-du-javelot", title: "La sagesse du javelot", kind: "enseignement",
    description: "Soirée de Vérités Profondes.", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 0, fullDuration: "2:00:07", isFullVideo: true, cover: "/images/extraits/sagesse-javelot.jpg",
    speakerId: JA, churchId: ABJ, date: "2026-09-08", verses: [],
  },
  {
    id: id(510), slug: "satan-ne-veut-pas-que-tu-reflechisses", title: "Satan ne veut pas que tu réfléchisses", kind: "enseignement",
    description: "Soirée de Vérités Profondes.", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 0, fullDuration: "2:23:40", isFullVideo: true, cover: "/images/extraits/satan-reflechisses.jpg",
    speakerId: JA, churchId: ABJ, date: "2026-09-01", verses: [],
  },
  {
    id: id(511), slug: "louange-et-adoration-tpm", title: "Temps de louange & d'adoration avec TPM", kind: "moment_fort",
    description: "Culte unique du dimanche 30 août 2026.", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 0, fullDuration: "2:08:26", isFullVideo: true, cover: "/images/extraits/louange-adoration-tpm.jpg",
    eventId: id(307), churchId: ABJ, speakerId: id(203), date: "2026-08-30", verses: [],
  },
  {
    id: id(512), slug: "objectifs-d-un-don-spirituel", title: "Comprendre les objectifs d'un don spirituel", kind: "enseignement",
    description: "Soirée de Vérités Profondes du mardi 25 août 2026.", platform: "youtube", sourceUrl: yt(PLACEHOLDER),
    startSeconds: 0, fullDuration: "1:55:30", isFullVideo: true, cover: "/images/extraits/don-spirituel.jpg",
    speakerId: id(202), churchId: ABJ, date: "2026-08-25", verses: [],
  },
];

export const TESTIMONIES: Testimony[] = [
  {
    id: id(601), slug: "guerison-des-yeux-apres-la-veillee", title: "Guérison des yeux après la veillée",
    summary: "Après des mois de baisse de vision, une sœur témoigne d'une amélioration constatée au lendemain du service prophétique.",
    story: [
      "Exemple de démonstration — ce récit illustre la mise en page d'un témoignage et sera remplacé par un témoignage validé par le comité MSA.",
      "Depuis plusieurs mois, ma vue baissait et je ne pouvais plus lire sans difficulté. Je suis venue à la Soirée de Vérités Profondes avec cette situation dans le cœur.",
      "Pendant le temps prophétique, le Pasteur a déclaré une parole sur les yeux. J'ai reçu Marc 5:34 et je suis repartie dans la paix.",
      "Le lendemain matin, j'ai pu lire ma Bible sans lunettes. Mon contrôle chez l'ophtalmologue est prévu et je rends gloire à Dieu.",
    ],
    categoryIds: [cat("guerison")], publicName: "Sœur A. K.", churchId: ABJ, eventId: id(304), speakerId: JA,
    eventDate: "2026-10-28", publishedAt: "2026-12-12", status: "publie", qualification: "verifie",
    verses: [{ book: "Mark", chapter: 5, verseStart: 34, version: "lsg", association: "service_prophetique", note: "Verset reçu pendant le service prophétique." }],
    clipIds: [id(502)], videoDuration: "3:15",
  },
  {
    id: id(602), slug: "restauration-emploi-en-3-semaines", title: "Restauration de mon emploi en 3 semaines",
    summary: "Licencié au début de l'automne, un frère de MSA Paris retrouve un poste trois semaines après les nuits de prière.",
    story: [
      "Exemple de démonstration — ce récit illustre la mise en page d'un témoignage et sera remplacé par un témoignage validé par le comité MSA.",
      "J'ai perdu mon emploi en septembre. J'ai suivi en ligne les trois soirées de prière « Re-apprendre à chercher Dieu ».",
      "Ésaïe 43:19 est devenu ma prière : « Voici, je vais faire une chose nouvelle ». Trois semaines plus tard, j'ai signé un nouveau contrat.",
    ],
    categoryIds: [cat("emploi"), cat("finances")], publicName: "Frère J. M.", churchId: CHURCHES[1].id, eventId: id(303), speakerId: JA,
    eventDate: "2026-09-15", publishedAt: "2026-10-26", status: "publie", qualification: "documente",
    verses: [{ book: "Isa", chapter: 43, verseStart: 19, version: "lsg", association: "priere" }],
    clipIds: [], videoDuration: "4:28",
  },
  {
    id: id(603), slug: "apres-7-ans-dieu-m-a-accorde-un-enfant", title: "Après 7 ans, Dieu m'a accordé un enfant",
    summary: "Une famille de MSA Ouagadougou témoigne de la naissance de leur enfant après sept ans d'attente.",
    story: [
      "Exemple de démonstration — ce récit illustre la mise en page d'un témoignage et sera remplacé par un témoignage validé par le comité MSA.",
      "Pendant sept ans nous avons attendu. Nous nous sommes accrochés à la prière d'Anne : « C'était pour cet enfant que je priais ».",
      "Aujourd'hui notre enfant est né et nous voulons que ce témoignage encourage d'autres familles.",
    ],
    categoryIds: [cat("fecondite")], publicName: "Famille T.", churchId: CHURCHES[2].id,
    eventDate: "2026-08-20", publishedAt: "2026-09-15", status: "publie", qualification: "verifie",
    verses: [{ book: "1Sam", chapter: 1, verseStart: 27, version: "lsg", association: "personnel" }],
    clipIds: [], videoDuration: "5:10",
  },
  {
    id: id(604), slug: "paix-retrouvee-dans-mon-foyer", title: "La paix retrouvée dans mon foyer",
    summary: "Un couple de MSA Douala raconte la réconciliation vécue après les Cultes d'Octobre.",
    story: [
      "Exemple de démonstration — ce récit illustre la mise en page d'un témoignage et sera remplacé par un témoignage validé par le comité MSA.",
      "Nous étions au bord de la séparation. En suivant les enseignements « Re-découvrir Christ dans l'Ancien Testament », nous avons recommencé à prier ensemble.",
    ],
    categoryIds: [cat("reconciliation"), cat("restauration-familiale")], publicName: "Anonyme", churchId: CHURCHES[3].id, eventId: id(305), speakerId: JA,
    eventDate: "2026-10-25", publishedAt: "2026-11-20", status: "publie", qualification: "verifie",
    verses: [{ book: "Phil", chapter: 4, verseStart: 6, verseEnd: 7, version: "lsg", association: "predication" }],
    clipIds: [id(507)],
  },
  {
    id: id(605), slug: "delivre-de-la-peur", title: "Délivré de la peur qui me paralysait",
    summary: "Témoignage en cours de vérification par le comité MSA.",
    story: ["Exemple de démonstration — soumission en attente."],
    categoryIds: [cat("delivrance")], publicName: "Anonyme", churchId: CHURCHES[4].id, eventId: id(301),
    eventDate: "2026-12-15", status: "en_verification", qualification: "soumis",
    verses: [{ book: "Isa", chapter: 43, verseStart: 1, version: "lsg", association: "predication" }], clipIds: [],
  },
  {
    id: id(606), slug: "nouvelle-naissance-a-montreal", title: "Ma nouvelle naissance",
    summary: "Soumission reçue, complément d'information demandé au contributeur.",
    story: ["Exemple de démonstration — soumission en attente."],
    categoryIds: [cat("salut")], publicName: "K. B.", churchId: CHURCHES[5].id,
    eventDate: "2026-11-29", status: "complement_demande", qualification: "soumis",
    verses: [{ book: "John", chapter: 3, verseStart: 16, version: "lsg", association: "a_posteriori" }], clipIds: [],
  },
];

export const NEWS: NewsArticle[] = [
  {
    id: id(701), slug: "cultes-de-novembre-decouvrir-christ-dans-1-rois", title: "Cultes de Novembre : découvrir Christ dans le livre de 1 Rois",
    subtitle: "Les dimanches 1er, 8, 15, 22 et 29 novembre 2026 — deux cultes chaque dimanche.",
    body: [
      "Durant tout le mois de novembre, la Maison de Sagesse et d'Adoration vous invite à découvrir Christ dans le livre de 1 Rois.",
      "1er culte de 07:45 à 09:45 GMT, 2e culte de 10:00 à 12:00 GMT, à Angré 7e tranche, salle Orxane Event, et en ligne sur les pages Maison de Sagesse et d'Adoration.",
      "Contacts : +225 07 11 46 7467 — +225 07 69 11 3805.",
    ],
    image: "/images/programmes/cultes-novembre-1-rois.jpg", category: "annonces", author: "Équipe éditoriale MSA",
    publishedAt: "2026-10-28", status: "publie", featured: true, churchId: ABJ, eventId: id(302),
  },
  {
    id: id(702), slug: "3-jours-de-jeune-et-3-soirees-de-priere", title: "3 jours de jeûne et 3 soirées de prière : re-apprendre à chercher Dieu",
    subtitle: "Lundi 14, mardi 15 et mercredi 16 septembre 2026, de 18:30 à 21:00.",
    body: [
      "Thème : « 03 nuits pour re-apprendre à chercher Dieu », avec le Pasteur Jacques Amessan.",
      "Église MSA, Angré 7e tranche, salle Orxane Event. En direct sur la page TikTok Jacques Amessan et sur la page YouTube Maison de Sagesse et d'Adoration.",
      "Contacts : +225 07 11 467 467 — +225 07 69 113 805.",
    ],
    image: "/images/programmes/jeune-3-nuits.jpg", category: "evenements", author: "Équipe éditoriale MSA",
    publishedAt: "2026-09-10", status: "publie", churchId: ABJ, eventId: id(303),
  },
  {
    id: id(703), slug: "soiree-verites-profondes-presence-de-dieu", title: "Soirée de Vérités Profondes : les pièces de la présence de Dieu (Partie 2)",
    subtitle: "Mardi 15 décembre 2026, 18:30 – 21:00 GMT, salle Orxane Event.",
    body: ["Retrouvez la deuxième partie de l'enseignement sur les pièces de la présence de Dieu avec le Pasteur Jacques Amessan."],
    image: "/images/programmes/verites-profondes-presence.jpg", category: "evenements", author: "Équipe éditoriale MSA",
    publishedAt: "2026-12-08", status: "publie", churchId: ABJ, eventId: id(301),
  },
  {
    id: id(704), slug: "bdm-magazine-nouvelle-edition", title: "BDM Magazine : nouvelle édition disponible",
    subtitle: "Le journal du ministère publie son nouveau numéro.",
    body: ["La nouvelle édition de BDM Magazine est disponible sur sa plateforme officielle."],
    image: "/images/programmes/verites-profondes-presence.jpg", category: "bdm", author: "Équipe éditoriale MSA",
    publishedAt: "2026-12-14", status: "publie",
  },
];

/** Catalogue saisi par l'équipe dans l'administration (aucun titre inventé en démonstration). */
export const BOOKS: Book[] = [];

export const MAGAZINE: MagazineIssue[] = [
  { id: id(801), title: "BDM Magazine", issue: "Édition de décembre 2026", date: "2026-12-14", description: "Le journal du ministère : enseignements, vie des églises et témoignages.", url: process.env.NEXT_PUBLIC_BDM_URL ?? "https://bdm-magazine.example" },
  { id: id(802), title: "BDM Magazine", issue: "Édition de septembre 2026", date: "2026-09-05", description: "Numéro de rentrée.", url: process.env.NEXT_PUBLIC_BDM_URL ?? "https://bdm-magazine.example" },
];

export const NOTIFICATIONS: AppNotification[] = [
  { id: id(901), kind: "temoignage", title: "Nouveau témoignage publié", body: "Guérison des yeux après la veillée", href: "/temoignages/guerison-des-yeux-apres-la-veillee", createdAt: "2026-12-16T18:20:00Z" },
  { id: id(902), kind: "news", title: "Nouvelle actualité MSA", body: "Soirée de Vérités Profondes : les pièces de la présence de Dieu", href: "/news/soiree-verites-profondes-presence-de-dieu", createdAt: "2026-12-16T16:30:00Z" },
  { id: id(903), kind: "programme", title: "Nouveau programme", body: "Soirée de Vérités Profondes — Veillée de fin d'année", href: "/programmes/verites-profondes-reveillon", createdAt: "2026-12-16T14:30:00Z" },
  { id: id(904), kind: "meditation", title: "Votre méditation du jour", body: "Hébreux 4:16 — Prenez un temps d'étude et de prière.", href: "/meditation", createdAt: "2026-12-15T07:00:00Z", read: true },
  { id: id(905), kind: "bdm", title: "BDM Magazine", body: "Une nouvelle édition est disponible.", href: "/bdm", createdAt: "2026-12-14T09:00:00Z", read: true },
];

const evangiles = [
  ...Array.from({ length: 28 }, (_, i) => `Matthieu ${i + 1}`),
  ...Array.from({ length: 16 }, (_, i) => `Marc ${i + 1}`),
  ...Array.from({ length: 24 }, (_, i) => `Luc ${i + 1}`),
  ...Array.from({ length: 21 }, (_, i) => `Jean ${i + 1}`),
];

function chunk<T>(arr: T[], days: number) {
  const size = Math.ceil(arr.length / days);
  return Array.from({ length: days }, (_, i) => ({ day: i + 1, readings: arr.slice(i * size, (i + 1) * size) })).filter((d) => d.readings.length);
}

export const READING_PLANS: ReadingPlan[] = [
  { id: id(1001), slug: "evangiles-30-jours", title: "Les Évangiles en 30 jours", description: "Matthieu, Marc, Luc et Jean, environ 3 chapitres par jour.", days: chunk(evangiles, 30), totalDays: 30 },
  {
    id: id(1002), slug: "la-priere", title: "Étudier la prière", description: "Sept jours pour apprendre à prier avec les Écritures.", totalDays: 7,
    days: ["Matthieu 6", "Luc 11", "Jean 17", "Philippiens 4", "Psaumes 23", "1 Samuel 1", "Hébreux 4"].map((r, i) => ({ day: i + 1, readings: [r] })),
  },
  {
    id: id(1003), slug: "la-foi", title: "Étudier la foi", description: "Dix jours sur la foi qui voit la gloire de Dieu.", totalDays: 10,
    days: ["Hébreux 11", "Marc 5", "Jean 11", "Romains 4", "Romains 8", "Jacques 2", "Genèse 15", "Matthieu 8", "Luc 7", "Ésaïe 43"].map((r, i) => ({ day: i + 1, readings: [r] })),
  },
  {
    id: id(1004), slug: "bible-en-un-an", title: "Lire la Bible en 1 an", description: "Environ 3 à 4 chapitres par jour, de la Genèse à l'Apocalypse.", totalDays: 365,
    days: [],
  },
];

