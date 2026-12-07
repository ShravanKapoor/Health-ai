import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { parseDescription } from "./fatsecret";

describe("parseDescription", () => {
  it("reads FatSecret's summary line", () => {
    expect(parseDescription("Per 100g - Calories: 52kcal | Fat: 0.17g | Carbs: 13.81g | Protein: 0.26g")).toEqual({ serving: "100g", grams: 100, kcal: 52, fat: 0.17, carbs: 13.81, protein: 0.26 });
    expect(parseDescription("Per 1 piece - Calories: 290kcal | Fat: 11.00g | Carbs: 40.00g | Protein: 6.00g")?.grams).toBeUndefined();
    expect(parseDescription("nonsense")).toBeNull();
  });
});
