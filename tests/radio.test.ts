import { describe, expect, it } from "vitest";
import { onAir, parseDuration, reanchor, smartOrder, upcoming } from "@/lib/radio";

const T = [{ id: "a", duration: 100 }, { id: "b", duration: 50 }, { id: "c", duration: 30 }];
const E = 1_000_000;

describe("Webradio", () => {
  it("calcule la piste et la seconde à l'antenne, en boucle", () => {
    expect(onAir(T, E, E + 0)).toMatchObject({ index: 0, offset: 0 });
    expect(onAir(T, E, E + 120_000)).toMatchObject({ index: 1, offset: 20 });
    expect(onAir(T, E, E + 179_000)).toMatchObject({ index: 2, offset: 29 });
    expect(onAir(T, E, E + 180_000 * 3 + 5_000)).toMatchObject({ index: 0, offset: 5 });
    expect(onAir([], E, E)).toBeNull();
  });
  it("annonce la suite avec les heures de début", () => {
    const u = upcoming(T, E, E + 120_000, 3);
    expect(u.map((x) => x.track.id)).toEqual(["c", "a", "b"]);
    expect(u[0].startsAt).toBe(E + 150_000);
    expect(u[1].startsAt).toBe(E + 180_000);
  });
  it("une modification de la grille ne coupe pas la piste en cours", () => {
    const now = E + 120_000; // « b » à 20 s
    const next = [{ id: "c", duration: 30 }, { id: "x", duration: 10 }, { id: "b", duration: 50 }, { id: "a", duration: 100 }];
    const e2 = reanchor(T, next, E, now);
    expect(onAir(next, e2, now)).toMatchObject({ index: 2, offset: 20 });
    // Piste en cours retirée : la suivante encore programmée démarre.
    const e3 = reanchor(T, [{ id: "a", duration: 100 }, { id: "c", duration: 30 }], E, now);
    expect(onAir([{ id: "a", duration: 100 }, { id: "c", duration: 30 }], e3, now)).toMatchObject({ index: 1, offset: 0 });
  });
  it("lit les durées saisies", () => {
    expect(parseDuration("1:05:30")).toBe(3930);
    expect(parseDuration("45:00")).toBe(2700);
    expect(parseDuration("90")).toBe(90);
    expect(parseDuration("1h")).toBeNull();
  });
});

describe("Programmation automatique", () => {
  const t = (id: string, kind: string, theme: string | null, series: string | null = null, part: number | null = null, active = true) =>
    ({ id, title: id, kind: kind as never, theme, series, part, active });
  const tracks = [
    t("s2", "predication", "Foi", "La foi qui déplace", 2), t("m1", "louange", "Adoration"), t("x", "enseignement", "Prière"),
    t("s1", "predication", "Foi", "la foi qui déplace", 1), t("y", "predication", "Foi"), t("m2", "louange", "Prière"),
    t("a", "annonce", null), t("off", "predication", "Foi", null, null, false), t("s3", "predication", "Foi", "La foi qui déplace", 3),
  ];
  it("garde chaque piste une fois, épisodes dans l'ordre, inactives à la fin", () => {
    for (const mode of ["theme", "serie"] as const) {
      const o = smartOrder(tracks, mode).map((x) => x.id);
      expect(new Set(o).size).toBe(tracks.length);
      expect(o.indexOf("s1")).toBeLessThan(o.indexOf("s2"));
      expect(o.indexOf("s2")).toBeLessThan(o.indexOf("s3"));
      expect(o.at(-1)).toBe("off");
    }
  });
  it("intercale la louange entre les messages", () => {
    const o = smartOrder(tracks, "theme");
    for (let i = 1; i < o.length; i++) expect(o[i].kind === "louange" && o[i - 1].kind === "louange").toBe(false);
    expect(o[0].kind).not.toBe("louange");
  });
  it("par thème, la Foi passe avant la Prière ; par série, la série d'abord", () => {
    const th = smartOrder(tracks, "theme").filter((x) => x.kind !== "louange" && x.kind !== "annonce" && x.active).map((x) => x.id);
    expect(th.indexOf("x")).toBe(th.length - 1);
    expect(smartOrder(tracks, "serie")[0].id).toBe("s1");
  });
});
