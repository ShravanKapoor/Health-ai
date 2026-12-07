import { describe, expect, it } from "vitest";
import { renderReport } from "./report";

const d = { name: "<Ravi>", weekLabel: "1–7 Dec", siteUrl: "https://x.app", unsubscribeUrl: "https://x.app/u", loggedDays: 5, avgKcal: 2100, kcalTarget: 2200, avgProtein: 110, proteinTarget: 140, avgWater: 0, waterTarget: 2500, weightChange: -0.4, unit: "kg", streak: 3, level: 2, topTip: "Add curd at lunch." };

describe("renderReport", () => {
  it("escapes names and includes key numbers", () => {
    const r = renderReport(d);
    expect(r.html).toContain("&lt;Ravi&gt;");
    expect(r.html).not.toContain("<Ravi>");
    expect(r.subject).toContain("5/7");
    expect(r.text).toContain("−0.4 kg");
    expect(r.text).toContain("Water: Not tracked");
  });
});
