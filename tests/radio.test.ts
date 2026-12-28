import { describe, expect, it } from "vitest";
import { onAir, parseDuration, reanchor, upcoming } from "@/lib/radio";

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
