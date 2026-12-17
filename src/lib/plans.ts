import type { ReadingPlan } from "@/lib/types";
import { BOOKS } from "@/lib/bible/books";
import { READING_PLANS } from "@/lib/data/seed";

function bibleInOneYear() {
  const chapters = BOOKS.flatMap((b) => Array.from({ length: b.chapters }, (_, i) => `${b.name} ${i + 1}`));
  return Array.from({ length: 365 }, (_, d) => ({
    day: d + 1,
    readings: chapters.slice(Math.floor((d * chapters.length) / 365), Math.floor(((d + 1) * chapters.length) / 365)),
  }));
}

/** Plans officiels (identiques en démo et en base : chargés par db:seed). */
export function officialPlans(): ReadingPlan[] {
  return READING_PLANS.map((p) => (p.slug === "bible-en-un-an" ? { ...p, days: bibleInOneYear() } : p));
}

/**
 * Construit un plan personnel : lecture de `fromBook` à `toBook` (ordre canonique),
 * `perDay` chapitres par jour.
 */
export function buildCustomPlan(opts: { title: string; fromOsis: string; toOsis: string; perDay: number }) {
  const start = BOOKS.findIndex((b) => b.osis === opts.fromOsis);
  const end = BOOKS.findIndex((b) => b.osis === opts.toOsis);
  if (start < 0 || end < 0 || end < start) return null;
  const perDay = Math.min(Math.max(Math.round(opts.perDay) || 1, 1), 20);
  const chapters = BOOKS.slice(start, end + 1).flatMap((b) => Array.from({ length: b.chapters }, (_, i) => `${b.name} ${i + 1}`));
  const days: { day: number; readings: string[] }[] = [];
  for (let i = 0; i < chapters.length; i += perDay) days.push({ day: days.length + 1, readings: chapters.slice(i, i + perDay) });
  const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());
  const range = start === end ? BOOKS[start].name : `${BOOKS[start].name} → ${BOOKS[end].name}`;
  return {
    id,
    slug: `perso-${id.slice(0, 8)}`,
    title: opts.title.trim().slice(0, 120) || range,
    description: `${range} · ${perDay} chapitre${perDay > 1 ? "s" : ""} par jour · ${days.length} jours`,
    days,
  };
}
