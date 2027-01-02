// Formes des réponses de l'API (voir src/lib/api-views.ts côté site).
export type VerseRef = { book: string; chapter: number; verseStart: number; verseEnd?: number | null };

export type TestimonyCard = {
  id: string; slug: string; title: string; summary: string; publicName: string; church: string | null;
  categoryIds: string[]; eventDate: string; publishedAt: string | null; verses: string[]; photo: string | null; qualification: string;
};

export type TestimonyDetail = {
  id: string; slug: string; title: string; summary: string; story: string[]; publicName: string; eventDate: string;
  publishedAt: string | null; qualification: string;
  church: { slug: string; name: string } | null; event: { slug: string; name: string } | null; speaker: { slug: string; name: string } | null;
  categories: Category[];
  verses: { ref: string; refObj: VerseRef; version: string; text: string | null; association: string; note: string | null }[];
  clips: ClipCard[]; photos: { url: string; caption: string | null }[]; shareUrl: string;
};

export type ClipCard = {
  id: string; slug: string; title: string; kind: string; date: string; cover: string | null; isFullVideo: boolean;
  startSeconds: number; endSeconds: number | null; fullDuration: string | null; verses: string[]; platform: string; audioUrl: string | null;
};

export type ClipDetail = ClipCard & {
  description: string; sourceUrl: string; embedUrl: string | null; watchUrl: string;
  speaker: Speaker | null; event: { slug: string; name: string } | null;
  verseTexts: { ref: string; refObj: VerseRef; text: string | null }[]; testimonies: TestimonyCard[];
};

export type EventCard = {
  id: string; slug: string; name: string; series: string | null; theme: string | null; type: string; status: string;
  startsAt: string; endsAt: string | null; city: string; country: string; venue: string; poster: string | null; church: string | null; featured: boolean;
  registration: { open: boolean; capacity: number | null; seatsTaken: number; maxSeats: number; seatsLeft: number | null } | null;
};

export type Registration = { seats: number; phone: string | null; createdAt: string } | null;

export type Prayer = {
  id: string; authorName: string; isAnonymous: boolean; church?: string; category: string; categoryLabel: string; body: string;
  status: "publie" | "masque"; answeredAt?: string; answerNote?: string; prayerCount: number; reportCount: number; createdAt: string;
  mine: boolean; prayedToday: boolean; reportedByMe: boolean;
};

export type Donations = { url: string | null; title: string; message: string; details: string };

export type EventDetail = EventCard & { description: string; sessions: { date: string; label: string }[]; speakers: Speaker[]; clips: ClipCard[]; testimonies: TestimonyCard[] };

export type NewsCard = { id: string; slug: string; title: string; subtitle: string; image: string | null; category: string; author: string; publishedAt: string };
export type NewsDetail = NewsCard & { body: string[]; shareUrl: string };

export type BookCard = { id: string; slug: string; title: string; subtitle: string; author: string; theme: string; cover: string | null; featured: boolean };
export type BookDetail = BookCard & {
  description: string; excerpt: string; publishedOn: string | null; pages: number | null; isbn: string | null;
  formats: { code: string; label: string }[]; price: string; buyUrl: string | null; readUrl: string | null; shareUrl: string; others: BookCard[];
};

export type MagazineIssue = { id: string; title: string; issue: string; date: string; description: string; cover: string | null; url: string };
export type Speaker = { id: string; slug: string; name: string; role: string; photo: string | null };
export type Category = { id: string; slug: string; name: string };
export type Book = { osis: string; name: string; abbr: string; chapters: number; testament: "AT" | "NT" };

export type Meta = {
  churches: { id: string; slug: string; name: string; city: string; country: string; isMain: boolean }[];
  categories: Category[]; speakers: Speaker[];
  events: { id: string; name: string; date: string; churchId: string | null; speakerIds: string[]; venue: string }[];
  books: Book[]; versions: { code: string; name: string; short: string }[];
  clipKinds: Record<string, string>; eventTypes: Record<string, string>;
  notificationTypes: { code: string; label: string }[];
};

export type Passage = { ref: string; refObj: VerseRef; text: string | null };

export type Home = {
  verseOfDay: Passage; meditation: Passage; featuredEvent: EventCard | null; featuredClip: ClipCard | null;
  upcoming: EventCard[]; clips: ClipCard[]; testimonies: TestimonyCard[];
  featuredTestimony?: TestimonyCard | null; testimonyCount?: number; news: NewsCard[]; books: BookCard[]; magazine: MagazineIssue | null;
  lesson?: { id: string; title: string; answerCount: number; closesAt: string } | null;
  live?: Live | null;
};

export type Chapter = {
  version: { code: string; name: string; short: string }; book: { osis: string; name: string; chapters: number };
  chapter: number; complete: boolean; verses: { verse: number; text: string }[]; testimonies: TestimonyCard[]; clips: ClipCard[];
};

export type AppNotification = { id: string; kind: string; title: string; body: string; href: string; createdAt: string; read?: boolean };
export type NotifPrefs = { churchId: string | null; types: Record<string, { inApp: boolean; push: boolean; email: boolean }> };

export type Me = {
  user: { id: string; name: string; roles: string[] }; unread: number;
  submissions: { id: string; slug: string; title: string; status: string; statusLabel: string; submittedAt: string | null }[];
};

// Comprendre la Bible
export type Seg = { text: string; ref?: VerseRef };
export type Rich = { type: "p" | "ul"; lines: Seg[][] }[];
export type UGroupRef = { key: string; name: string; testament: "AT" | "NT"; color: string; count: number };
export type UBookRef = { osis: string; slug: string; name: string; chapters: number; hasSheet: boolean };
export type Understanding = {
  module: { title: string; subtitle: string; verse: { ref: string; text: string } };
  levels: { n: string; title: string; text: string }[];
  bible: { title: string; subtitle: string; summary: Rich; conclusion: string; refs: Seg[]; axes: { name: string; message: string; development: Rich }[]; testamentsNote: string; founding: Rich } | null;
  testaments: { key: string; title: string; subtitle: string; label: string; summary: string; principles: string[] }[];
  groups: (UGroupRef & { dimension: string; books: UBookRef[] })[];
  themes: { key: string; title: string; summary: Rich; items: { label: string; osis: string | null }[] }[];
  charter: { title: string; subtitle: string; foundations: string[]; distinctions: { title: string; text: string }[]; note: Rich } | null;
};
export type BookSheet = {
  book: UBookRef & { testament: "AT" | "NT" };
  group: UGroupRef;
  sheet: {
    subtitle: string; summary: string; centralIdea: Seg[];
    sections: { key: string; n: number; title: string; body: Rich }[];
    principles: { principle: string; ref: Seg[]; teaching: Seg[] }[];
    connections: { from: Seg[]; to: Seg[]; ref: Seg[] }[];
  } | null;
  pending: { n: number; title: string; hint: string }[];
  prev: { osis: string; name: string } | null;
  next: { osis: string; name: string } | null;
};
export type GroupDetail = {
  group: UGroupRef & { dimension: string; summary: Rich };
  books: (UBookRef & { subtitle: string })[];
  sections: { key: string; title: string; body: Rich }[];
};

// Webradio
export type RadioItem = { id: string; title: string; artist: string; kind: string; src: string; duration: number; clipId: string | null;
  theme: string | null; series: string | null; part: number | null; summary: string | null };
export type RadioState = {
  name: string; tagline: string; onAir: boolean; serverTime: number;
  now: (RadioItem & { offset: number; startsAt: number; endsAt: number }) | null;
  next: (RadioItem & { startsAt: number })[];
};

export type LessonQuestion = {
  id: string; title: string; context: string; opensAt: string; closesAt: string; open: boolean; status: "brouillon" | "publie";
  answerCount: number; event?: { slug: string; name: string }; clip?: { slug: string; title: string };
};
export type LessonAnswer = {
  id: string; questionId: string; authorName: string; church?: string; body: string; status: "publie" | "masque";
  voteCount: number; reportCount: number; createdAt: string; mine: boolean; votedByMe: boolean; reportedByMe: boolean; rank?: number;
};
export type LessonPoints = { semaine: number; mois: number; total: number; answers: number; podiums: number };
export type LessonsHome = {
  current: LessonQuestion | null; points: LessonPoints | null; rules: { label: string; points: number }[];
  past: (LessonQuestion & { top: LessonAnswer | null })[];
};
export type LeaderRow = { userId: string; name: string; church?: string; points: number; answers: number; podiums: number; rank: number; me: boolean };
export type Leaderboard = {
  period: string; periods: { value: string; label: string }[]; members: LeaderRow[];
  churches: { church: string; points: number; members: number }[]; visible: boolean;
};

export type Live = {
  id: string; title: string; url: string; platform: "youtube" | "facebook" | "autre"; embedUrl: string | null;
  startedAt: string; endedAt: string | null; eventId: string | null; event?: { slug: string; name: string }; church?: string;
};
