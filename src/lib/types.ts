// Types métier partagés par l'interface, la couche de données et les tests.
// Ils reflètent le schéma PostgreSQL de db/migrations.

export type UUID = string;

export type Church = {
  id: UUID;
  slug: string;
  name: string;
  country: string;
  city: string;
  description: string;
  isMain?: boolean;
};

export type Speaker = {
  id: UUID;
  slug: string;
  name: string;
  role: string;
  ministry: string;
  country: string;
  bio: string;
  photo?: string;
};

export type EventType =
  | "culte"
  | "veillee"
  | "convention"
  | "conference"
  | "seminaire"
  | "retraite"
  | "service_prophetique"
  | "invitation_exterieure"
  | "autre";

export type MsaEvent = {
  id: UUID;
  slug: string;
  name: string;
  series?: string; // ex. « Soirée de Vérités Profondes », « Cultes de Novembre »
  theme?: string;
  type: EventType;
  description: string;
  startsAt: string; // ISO
  endsAt?: string;
  city: string;
  country: string;
  venue: string;
  churchId?: UUID; // facultatif : programme extérieur possible
  externalOrganizer?: string;
  speakerIds: UUID[];
  poster?: string;
  sessions?: { date: string; label: string }[];
  status: "annonce" | "en_cours" | "termine" | "annule";
  /** Programme mis en avant sur l'accueil. */
  featured?: boolean;
  /** Inscriptions ouvertes (« Je participe »). */
  registrationOpen?: boolean;
  capacity?: number;
  maxSeats?: number;
  seatsTaken?: number;
};

/** Référence canonique, indépendante de la traduction. */
export type VerseRef = {
  book: string; // code OSIS, ex. "Mark"
  chapter: number;
  verseStart: number;
  verseEnd?: number;
};

export type VerseAssociationType =
  | "predication"
  | "service_prophetique"
  | "personnel"
  | "priere"
  | "a_posteriori"
  | "autre";

export type LinkedVerse = VerseRef & {
  version: string;
  association: VerseAssociationType;
  note?: string;
};

export type TestimonyStatus =
  | "brouillon"
  | "soumis"
  | "en_verification"
  | "complement_demande"
  | "en_attente_decision"
  | "valide"
  | "publie"
  | "rejete"
  | "archive";

export type Category = { id: UUID; slug: string; name: string };

export type Testimony = {
  id: UUID;
  slug: string;
  title: string;
  summary: string;
  story: string[]; // paragraphes
  categoryIds: UUID[];
  publicName: string; // « Anonyme » si publication anonyme
  churchId: UUID;
  eventId?: UUID;
  speakerId?: UUID;
  eventDate: string;
  publishedAt?: string;
  status: TestimonyStatus;
  qualification: "soumis" | "verifie" | "documente" | "publie";
  verses: LinkedVerse[];
  clipIds: UUID[];
  photo?: string;
  videoDuration?: string;
  featuredAt?: string; // mis à la une par le comité
};

export type ClipKind =
  | "predication"
  | "service_prophetique"
  | "priere"
  | "enseignement"
  | "exhortation"
  | "temoignage_video"
  | "moment_fort"
  | "conference";

export type VideoClip = {
  id: UUID;
  slug: string;
  title: string;
  description: string;
  kind: ClipKind;
  platform: "youtube" | "facebook" | "hosted" | "autre";
  sourceUrl: string; // vidéo intégrale
  startSeconds: number;
  endSeconds?: number;
  fullDuration?: string; // durée de la vidéo intégrale, affichée sur la miniature
  isFullVideo: boolean; // vidéo intégrale ou extrait référencé
  cover: string;
  eventId?: UUID;
  speakerId?: UUID;
  churchId?: UUID;
  date: string;
  verses: VerseRef[];
  /** Fichier audio de la prédication (https), écoutable écran éteint. */
  audioUrl?: string;
};

export type NewsCategory =
  | "actualites"
  | "annonces"
  | "vie_des_eglises"
  | "evenements"
  | "communiques"
  | "enseignements"
  | "ministere"
  | "bdm";

export type NewsArticle = {
  id: UUID;
  slug: string;
  title: string;
  subtitle: string;
  body: string[];
  image: string;
  category: NewsCategory;
  author: string;
  publishedAt: string;
  updatedAt?: string;
  status: "brouillon" | "programme" | "publie" | "archive";
  featured?: boolean;
  churchId?: UUID;
  eventId?: UUID;
};

/** Livre de la bibliothèque Sophos (Pasteur Jacques Amessan). */
export type Book = {
  id: UUID;
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  theme: string;
  description: string;
  excerpt: string;
  cover?: string;
  publishedOn?: string;
  pages?: number;
  isbn?: string;
  formats: ("papier" | "numerique" | "audio")[];
  price: string;
  buyUrl?: string;
  readUrl?: string;
  featured: boolean;
};

export type MagazineIssue = {
  id: UUID;
  title: string;
  issue: string;
  date: string;
  description: string;
  cover?: string;
  url: string;
};

export type NotificationKind =
  | "temoignage"
  | "extrait"
  | "news"
  | "programme"
  | "bdm"
  | "plan_lecture"
  | "meditation"
  | "memorisation"
  | "moderation"
  | "sophos"
  | "priere" | "lecon" | "lecon_vote" | "direct"
  | "rappel_programme";

export type AppNotification = {
  id: UUID;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  read?: boolean;
};

export type ReadingPlan = {
  id: UUID;
  slug: string;
  title: string;
  description: string;
  days: { day: number; readings: string[] }[];
  totalDays: number;
};

export type PrayerCategory = "sante" | "famille" | "travail" | "finances" | "etudes" | "spirituel" | "delivrance" | "autre";

export type PrayerRequest = {
  id: UUID;
  authorName: string;
  isAnonymous: boolean;
  church?: string;
  category: PrayerCategory;
  body: string;
  status: "publie" | "masque";
  answeredAt?: string;
  answerNote?: string;
  prayerCount: number;
  reportCount: number;
  createdAt: string;
  mine: boolean;
  prayedToday: boolean;
  reportedByMe: boolean;
};

export type DonationSettings = {
  url: string | null;
  title: string;
  message: string;
  details: string; // autres moyens (texte libre, une ligne par moyen)
};
