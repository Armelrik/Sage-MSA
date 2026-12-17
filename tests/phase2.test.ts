import { describe, expect, it } from "vitest";
import { buildCustomPlan, officialPlans } from "@/lib/plans";
import { activityStreak, EMPTY_STORE } from "@/lib/personal";
import { meditationOfDay, verseOfDay } from "@/lib/daily";

describe("plans personnels", () => {
  it("découpe les Évangiles en jours", () => {
    const p = buildCustomPlan({ title: "", fromOsis: "Matt", toOsis: "John", perDay: 1 })!;
    expect(p.slug.startsWith("perso-")).toBe(true);
    expect(p.days.length).toBe(89);
    expect(p.days[0].readings).toEqual(["Matthieu 1"]);
    expect(p.days.at(-1)!.readings).toEqual(["Jean 21"]);
  });
  it("refuse un ordre inversé", () => {
    expect(buildCustomPlan({ title: "x", fromOsis: "John", toOsis: "Matt", perDay: 2 })).toBeNull();
  });
  it("la Bible en un an couvre 1189 chapitres", () => {
    const plan = officialPlans().find((p) => p.slug === "bible-en-un-an")!;
    expect(plan.days.length).toBe(365);
    expect(plan.days.flatMap((d) => d.readings).length).toBe(1189);
  });
});

describe("série d'activité", () => {
  it("compte les jours consécutifs jusqu'à hier", () => {
    const today = new Date("2026-12-17T10:00:00Z");
    const s = { ...EMPTY_STORE, history: ["2026-12-16", "2026-12-15", "2026-12-13"].map((d) => ({ href: "/", label: "", at: `${d}T08:00:00Z` })) };
    expect(activityStreak(s, today)).toBe(2);
  });
});

describe("rotation quotidienne", () => {
  it("change chaque jour", () => {
    const a = new Date("2026-12-17T10:00:00Z"), b = new Date("2026-12-18T10:00:00Z");
    expect(verseOfDay(a)).not.toEqual(verseOfDay(b));
    expect(meditationOfDay(a)).toBeTruthy();
  });
});
