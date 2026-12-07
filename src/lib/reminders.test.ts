import { describe, expect, it } from "vitest";
import { localHour, pickReminder } from "./reminders";

const base = { hour: 0, meals: new Set<string>(), waterMl: 0, waterTarget: 2000, weighedToday: false };
const all = { meals: true, water: true, weigh: true };

describe("pickReminder", () => {
  it("nudges a missing meal only", () => {
    expect(pickReminder({ ...base, hour: 14 }, all)?.tag).toBe("meal-lunch");
    expect(pickReminder({ ...base, hour: 14, meals: new Set(["lunch"]) }, all)).toBeNull();
  });
  it("respects preferences", () => {
    expect(pickReminder({ ...base, hour: 14 }, { ...all, meals: false })).toBeNull();
  });
  it("only nudges water when behind", () => {
    expect(pickReminder({ ...base, hour: 16, waterMl: 500 }, all)?.tag).toBe("water");
    expect(pickReminder({ ...base, hour: 16, waterMl: 1500 }, all)).toBeNull();
  });
  it("reads the local hour", () => {
    expect(localHour("Asia/Kolkata", new Date("2026-12-07T03:30:00Z"))).toBe(9);
  });
});
