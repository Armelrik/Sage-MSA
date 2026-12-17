import type { MetadataRoute } from "next";
import { getClips, getEvents, getNews, getPublishedTestimonies, getChurches, getSpeakers } from "@/lib/data";
import { SITE_URL } from "@/lib/format";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [t, c, n, e, ch, s] = await Promise.all([getPublishedTestimonies(), getClips(), getNews(), getEvents(), getChurches(), getSpeakers()]);
  const u = (p: string) => ({ url: `${SITE_URL}${p}` });
  return [
    ...["/", "/temoignages", "/extraits", "/bible", "/news", "/bdm", "/programmes", "/eglises"].map(u),
    ...t.map((x) => u(`/temoignages/${x.slug}`)), ...c.map((x) => u(`/extraits/${x.slug}`)), ...n.map((x) => u(`/news/${x.slug}`)),
    ...e.map((x) => u(`/programmes/${x.slug}`)), ...ch.map((x) => u(`/eglises/${x.slug}`)), ...s.map((x) => u(`/intervenants/${x.slug}`)),
  ];
}
