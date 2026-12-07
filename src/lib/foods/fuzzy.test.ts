import { describe, expect, it } from "vitest";
import { searchBuiltin } from "./builtin";
import { distance, tokens } from "./fuzzy";

const top = (q: string) => searchBuiltin(q, 3).map((f) => f.name);

describe("forgiving food search", () => {
  it("handles Indian spelling variants", () => {
    expect(top("Gobi Pratha")[0]).toBe("Gobi paratha");
    expect(top("gobhi parantha")[0]).toBe("Gobi paratha");
    expect(top("aaloo paratha")[0]).toBe("Aloo paratha");
    expect(top("chapathi")[0]).toBe("Roti / chapati");
    expect(top("daal")).toContain("Dal (tadka)");
    expect(top("chhole")[0]).toBe("Chole");
    expect(top("idly")[0]).toBe("Idli");
  });
  it("tolerates typos and partial words", () => {
    expect(top("biryni")[0]).toMatch(/biryani/i);
    expect(top("panner butter")[0]).toBe("Paneer butter masala");
    expect(top("samos")[0]).toBe("Samosa");
    expect(top("rajma")[0]).toBe("Rajma");
  });
  it("does not match nonsense", () => {
    expect(top("xyzfood")).toEqual([]);
  });
  it("folds and measures", () => {
    expect(tokens("Dhaal")).toEqual(tokens("dal"));
    expect(distance("parata", "prata", 2)).toBe(1);
  });
});
