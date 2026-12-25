"use client";
import { useRouter } from "next/navigation";
import { BOOKS, bookBySlug } from "@/lib/bible/books";
import { isRead } from "@/lib/bible/reading";
import { useReads } from "@/lib/useReads";

export function ChapterPicker({ bookSlug, chapter, version, compare }: { bookSlug: string; chapter: number; version: string; compare?: string }) {
  const router = useRouter();
  const book = bookBySlug(bookSlug)!;
  const { map } = useReads();
  const go = (slug: string, ch: number) => {
    const p = new URLSearchParams();
    if (version !== "lsg") p.set("v", version);
    if (compare) p.set("compare", compare);
    router.push(`/bible/${slug}/${ch}${p.toString() ? `?${p}` : ""}`);
  };
  return (
    <div className="flex gap-2">
      <select aria-label="Livre" className="input w-44" value={bookSlug} onChange={(e) => go(e.target.value, 1)}>
        <optgroup label="Ancien Testament">{BOOKS.filter((b) => b.testament === "AT").map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</optgroup>
        <optgroup label="Nouveau Testament">{BOOKS.filter((b) => b.testament === "NT").map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</optgroup>
      </select>
      <select aria-label="Chapitre" className="input w-36" value={chapter} onChange={(e) => go(bookSlug, Number(e.target.value))}>
        {Array.from({ length: book.chapters }, (_, i) => <option key={i} value={i + 1}>Chapitre {i + 1}{isRead(map, version, book.osis, i + 1) ? " ✓" : ""}</option>)}
      </select>
    </div>
  );
}
