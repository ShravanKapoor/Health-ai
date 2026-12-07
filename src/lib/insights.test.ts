import { describe, expect, it } from "vitest";
import { insights, streak, summarize, type DayStat } from "./insights";

const d = (i: number, kcal: number, extra: Partial<DayStat> = {}): DayStat => ({ day: `2026-12-0${i + 1}`, kcal, protein: 100, carbs: 200, fat: 60, entries: kcal ? 3 : 0, water: 0, ...extra });
const T = { kcal: 2000, protein: 120, carbs: 230, fat: 65, water: 2000, goal: "lose" as const };

describe("insights", () => {
  it("asks for logs when nothing is logged", () => {
    expect(insights([d(0, 0)], T, null, "kg")[0].title).toMatch(/Log a few days/);
  });
  it("averages only logged days", () => {
    expect(summarize([d(0, 2000), d(1, 0), d(2, 1000)]).kcal).toBe(1500);
  });
  it("flags being over target", () => {
    const out = insights([d(0, 2500), d(1, 2500), d(2, 2500), d(3, 2500)], T, null, "kg");
    expect(out.some((x) => x.title === "About 500 kcal over target" && x.tone === "watch")).toBe(true);
  });
  it("counts a streak, ignoring an empty today", () => {
    expect(streak([d(0, 0), d(1, 1800), d(2, 1900), d(3, 0)])).toBe(2);
    expect(streak([d(0, 1800), d(1, 0), d(2, 1900)])).toBe(1);
  });
});
