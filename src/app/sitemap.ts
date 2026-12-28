import type { MetadataRoute } from "next";
import { getClips, getEvents, getNews, getPublishedTestimonies, getChurches, getSpeakers, getBooks } from "@/lib/data";
import { SITE_URL } from "@/lib/format";
import { BOOKS } from "@/lib/bible/books";
import { GROUPS } from "@/lib/teaching/structure";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [t, c, n, e, ch, s, b] = await Promise.all([getPublishedTestimonies(), getClips(), getNews(), getEvents(), getChurches(), getSpeakers(), getBooks()]);
  const u = (p: string) => ({ url: `${SITE_URL}${p}` });
  return [
    ...["/", "/temoignages", "/extraits", "/bible", "/news", "/bdm", "/bibliotheque", "/programmes", "/eglises", "/priere", "/ecouter", "/radio", "/dons", "/comprendre", "/comprendre/charte"].map(u),
    ...GROUPS.map((g) => u(`/comprendre/groupes/${g.key}`)), ...BOOKS.map((x) => u(`/comprendre/livres/${x.slug}`)),
    ...t.map((x) => u(`/temoignages/${x.slug}`)), ...c.map((x) => u(`/extraits/${x.slug}`)), ...n.map((x) => u(`/news/${x.slug}`)),
    ...e.map((x) => u(`/programmes/${x.slug}`)), ...ch.map((x) => u(`/eglises/${x.slug}`)), ...s.map((x) => u(`/intervenants/${x.slug}`)), ...b.map((x) => u(`/bibliotheque/${x.slug}`)),
  ];
}
