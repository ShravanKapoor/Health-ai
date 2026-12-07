import { describe, expect, it } from "vitest";
import { bestStreak, currentStreak, gamify, levelFor } from "./gamify";

describe("gamify", () => {
  it("counts streaks", () => {
    const s = new Set(["2026-12-01", "2026-12-02", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(currentStreak(s, "2026-12-07")).toBe(3);
    expect(currentStreak(s, "2026-12-06")).toBe(3);
    expect(currentStreak(s, "2026-12-09")).toBe(0);
    expect(bestStreak(s)).toBe(3);
  });
  it("levels up", () => {
    expect(levelFor(0).level).toBe(1);
    expect(levelFor(50).level).toBe(2);
    expect(levelFor(199).level).toBe(2);
    expect(levelFor(200).level).toBe(3);
  });
  it("earns badges", () => {
    const g = gamify({ today: "2026-12-07", foodDays: new Map([["2026-12-07", { kcal: 2000, protein: 120, entries: 3 }]]), waterDays: new Map([["2026-12-07", 2500]]), weighDays: [], moodDays: [], targets: { kcal: 2000, protein: 120, water: 2000 } });
    expect(g.badges.find((b) => b.id === "first")?.earned).toBe(true);
    expect(g.badges.find((b) => b.id === "water1")?.earned).toBe(true);
    expect(g.streak).toBe(1);
  });
});
