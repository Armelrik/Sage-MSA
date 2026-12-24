import "server-only";
import type { Book, Church, MsaEvent, NewsArticle, PrayerRequest, Speaker, Testimony, VideoClip } from "@/lib/types";
import { BOOK_FORMAT_LABELS, PRAYER_CATEGORY_LABELS } from "@/lib/labels";
import { formatRef } from "@/lib/bible/refs";
import { embedUrl, watchUrl } from "@/lib/video";
import { abs } from "@/lib/api";
import { isRegistrationOpen } from "@/lib/registration";

// Représentations JSON envoyées à l'application mobile (images en URL absolue).

export const testimonyCard = (t: Testimony, churches: Church[]) => ({
  id: t.id, slug: t.slug, title: t.title, summary: t.summary, publicName: t.publicName,
  church: churches.find((c) => c.id === t.churchId)?.name ?? null,
  categoryIds: t.categoryIds, eventDate: t.eventDate, publishedAt: t.publishedAt ?? null,
  verses: t.verses.map((v) => formatRef(v)), photo: abs(t.photo) ?? null, qualification: t.qualification,
});

export const clipCard = (c: VideoClip) => ({
  id: c.id, slug: c.slug, title: c.title, kind: c.kind, date: c.date, cover: abs(c.cover) ?? null,
  isFullVideo: c.isFullVideo, startSeconds: c.startSeconds, endSeconds: c.endSeconds ?? null, fullDuration: c.fullDuration ?? null,
  verses: c.verses.map((v) => formatRef(v)), platform: c.platform, audioUrl: abs(c.audioUrl) ?? null,
});

export const clipDetail = (c: VideoClip) => ({
  ...clipCard(c), description: c.description, sourceUrl: c.sourceUrl.replace(/#.*$/, ""),
  embedUrl: c.platform === "youtube" ? embedUrl(c.sourceUrl, c.startSeconds, c.endSeconds) : null, watchUrl: watchUrl(c.sourceUrl, c.startSeconds), speakerId: c.speakerId ?? null, eventId: c.eventId ?? null,
  refs: c.verses,
});

export const eventCard = (e: MsaEvent, churches: Church[]) => ({
  id: e.id, slug: e.slug, name: e.name, series: e.series ?? null, theme: e.theme ?? null, type: e.type, status: e.status,
  startsAt: e.startsAt, endsAt: e.endsAt ?? null, city: e.city, country: e.country, venue: e.venue, poster: abs(e.poster) ?? null,
  church: churches.find((c) => c.id === e.churchId)?.name ?? e.externalOrganizer ?? null, featured: Boolean(e.featured),
  registration: e.registrationOpen ? {
    open: isRegistrationOpen(e), capacity: e.capacity ?? null, seatsTaken: e.seatsTaken ?? 0, maxSeats: e.maxSeats ?? 5,
    seatsLeft: e.capacity ? Math.max(e.capacity - (e.seatsTaken ?? 0), 0) : null,
  } : null,
});

export const prayerView = (p: PrayerRequest) => ({
  ...p, categoryLabel: PRAYER_CATEGORY_LABELS[p.category] ?? p.category,
});

export const newsCard = (n: NewsArticle) => ({
  id: n.id, slug: n.slug, title: n.title, subtitle: n.subtitle, image: abs(n.image) ?? null, category: n.category,
  author: n.author, publishedAt: n.publishedAt,
});

export const speakerCard = (s: Speaker) => ({ id: s.id, slug: s.slug, name: s.name, role: s.role, photo: abs(s.photo) ?? null });

export const bookCard = (b: Book) => ({
  id: b.id, slug: b.slug, title: b.title, subtitle: b.subtitle, author: b.author, theme: b.theme, cover: abs(b.cover) ?? null, featured: b.featured,
});

export const bookDetail = (b: Book) => ({
  ...bookCard(b), description: b.description, excerpt: b.excerpt, publishedOn: b.publishedOn ?? null, pages: b.pages ?? null, isbn: b.isbn ?? null,
  formats: b.formats.map((f) => ({ code: f, label: BOOK_FORMAT_LABELS[f] ?? f })), price: b.price,
  buyUrl: b.buyUrl ?? null, readUrl: abs(b.readUrl) ?? null, shareUrl: abs(`/bibliotheque/${b.slug}`),
});
