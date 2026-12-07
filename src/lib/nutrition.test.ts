import { describe, expect, it } from "vitest";
import { bmr, cmToFtIn, ftInToCm, kgToLb, lbToKg, onboardingSchema, targets } from "./nutrition";

describe("bmr", () => {
  it("matches Mifflin-St Jeor for a man", () => {
    expect(bmr({ sex: "male", age: 30, heightCm: 180, weightKg: 80 })).toBe(1780);
  });
  it("matches Mifflin-St Jeor for a woman", () => {
    expect(bmr({ sex: "female", age: 30, heightCm: 165, weightKg: 60 })).toBeCloseTo(1320.25);
  });
});

describe("targets", () => {
  const base = { sex: "male" as const, age: 30, heightCm: 180, weightKg: 80, activity: "moderate" as const };
  it("adds macros up to roughly the calorie target", () => {
    const t = targets({ ...base, goal: "maintain" });
    expect(t.kcal).toBe(2760);
    const fromMacros = t.protein * 4 + t.carbs * 4 + t.fat * 9;
    expect(Math.abs(fromMacros - t.kcal)).toBeLessThan(15);
  });
  it("creates a deficit to lose weight", () => {
    expect(targets({ ...base, goal: "lose" }).kcal).toBe(2260);
  });
  it("never goes below the safety floor", () => {
    const t = targets({ sex: "female", age: 70, heightCm: 150, weightKg: 45, activity: "sedentary", goal: "lose" });
    expect(t.kcal).toBe(1200);
  });
});

describe("units", () => {
  it("round-trips weight", () => {
    expect(lbToKg(kgToLb(72.5))).toBeCloseTo(72.5);
  });
  it("converts height", () => {
    expect(cmToFtIn(180)).toEqual({ ft: 5, inch: 11 });
    expect(ftInToCm(6, 0)).toBeCloseTo(182.88);
  });
});

describe("onboardingSchema", () => {
  it("rejects under-16s", () => {
    const r = onboardingSchema.safeParse({ displayName: "A", sex: "male", age: 14, heightCm: 170, weightKg: 60, activity: "light", goal: "maintain", units: "metric" });
    expect(r.success).toBe(false);
  });
});
