import { expect, it } from "vitest";
import { addDays, daysBetween, labelDay, validDay } from "./day";

it("moves across month and year ends", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  expect(daysBetween("2026-12-01", "2026-12-08")).toBe(7);
});
it("labels nearby days", () => {
  expect(labelDay("2026-12-07", "2026-12-07")).toBe("Today");
  expect(labelDay("2026-12-06", "2026-12-07")).toBe("Yesterday");
});
it("rejects bad dates", () => {
  expect(validDay("2026-13-40", "x")).toBe("x");
  expect(validDay("hello", "x")).toBe("x");
  expect(validDay("2026-12-07", "x")).toBe("2026-12-07");
});
