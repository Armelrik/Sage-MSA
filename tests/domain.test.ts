import { describe, expect, it } from "vitest";
import { parseRef, formatRef, refHref } from "@/lib/bible/refs";
import { findBook, BOOKS } from "@/lib/bible/books";
import { newCard, review, maskWords, recallScore } from "@/lib/srs";
import { embedUrl, parseTimecode, formatTimecode, youtubeId } from "@/lib/video";
import { canTransition, can, nextStatuses } from "@/lib/permissions";

describe("Bible", () => {
  it("66 livres", () => expect(BOOKS).toHaveLength(66));
  it("analyse les références françaises", () => {
    expect(parseRef("Marc 5:34")).toEqual({ book: "Mark", chapter: 5, verseStart: 34 });
    expect(parseRef("Ésaïe 43:18-19")).toEqual({ book: "Isa", chapter: 43, verseStart: 18, verseEnd: 19 });
    expect(parseRef("1 Samuel 1.27")?.book).toBe("1Sam");
    expect(parseRef("Jean 99:1")).toBeNull();
    expect(findBook("esaie")?.osis).toBe("Isa");
  });
  it("formate et lie", () => {
    expect(formatRef({ book: "Phil", chapter: 4, verseStart: 13 })).toBe("Philippiens 4:13");
    expect(refHref({ book: "Mark", chapter: 5, verseStart: 34 })).toBe("/bible/marc/5?hl=34#v34");
  });
});

describe("Répétition espacée", () => {
  it("espace les réussites et ramène les échecs", () => {
    const now = new Date("2026-12-16T00:00:00Z");
    let c = review(newCard(now), 5, now);
    expect(c.intervalDays).toBe(1);
    c = review(c, 5, now);
    expect(c.intervalDays).toBe(3);
    const fail = review(c, 1, now);
    expect(fail.intervalDays).toBe(0);
    expect(fail.level).toBe("a_reviser");
  });
  it("masque et note", () => {
    expect(maskWords("Je puis tout par celui qui me fortifie", 0.5).hidden.length).toBeGreaterThan(0);
    expect(recallScore("Je puis tout par celui qui me fortifie.", "je puis tout par celui qui me fortifie")).toBe(1);
  });
});

describe("Vidéo", () => {
  it("minutage", () => {
    expect(parseTimecode("00:42:15")).toBe(2535);
    expect(formatTimecode(2535)).toBe("42:15");
    expect(youtubeId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(embedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ", 2535, 2730)).toContain("start=2535&rel=0&modestbranding=1&end=2730");
  });
});

describe("Gouvernance", () => {
  it("seul le comité publie un témoignage", () => {
    expect(canTransition("valide", "publie", { roles: ["comite"], isOwner: false })).toBe(true);
    for (const r of ["media", "editorial", "super_admin", "contributeur"] as const)
      expect(canTransition("valide", "publie", { roles: [r], isOwner: false })).toBe(false);
    expect(nextStatuses("soumis", { roles: ["comite"], isOwner: false })).toContain("en_verification");
  });
  it("seule l'équipe éditoriale publie les News", () => {
    expect(can(["editorial"], "news.publish")).toBe(true);
    expect(can(["super_admin"], "news.publish")).toBe(false);
  });
});
