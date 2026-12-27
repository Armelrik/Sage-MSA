import { describe, expect, it } from "vitest";
import { rich, segments } from "@/lib/teaching/rich";
import { BOOKS } from "@/lib/bible/books";
import { GROUPS, groupBooks, groupOf } from "@/lib/teaching/structure";

describe("Comprendre la Bible", () => {
  it("les 10 groupes couvrent les 66 livres, 39 + 27", () => {
    expect(GROUPS.reduce((n, g) => n + groupBooks(g).length, 0)).toBe(66);
    expect(GROUPS.filter((g) => g.testament === "AT").reduce((n, g) => n + groupBooks(g).length, 0)).toBe(39);
    expect(groupOf(BOOKS.find((b) => b.osis === "Dan")!).key).toBe("grands-prophetes");
    expect(groupOf(BOOKS.find((b) => b.osis === "Heb")!).key).toBe("epitres-generales");
  });
  it("reconnaît les références dans le texte", () => {
    const s = segments("Dans Luc 24:27, puis Genèse 2:16-17 et Romains 4 ; pas Chapitre 3.");
    expect(s.filter((x) => x.ref).map((x) => x.text)).toEqual(["Luc 24:27", "Genèse 2:16-17", "Romains 4"]);
    expect(s.map((x) => x.text).join("")).toBe("Dans Luc 24:27, puis Genèse 2:16-17 et Romains 4 ; pas Chapitre 3.");
  });
  it("découpe paragraphes et listes (retours à la ligne Windows compris)", () => {
    const b = rich("Un paragraphe.\r\n\r\n- un\r\n- deux");
    expect(b.map((x) => x.type)).toEqual(["p", "ul"]);
    expect(b[1].lines).toHaveLength(2);
  });
});
