import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { firstNumber } from "./google";

describe("firstNumber", () => {
  it("reads rollup values", () => {
    expect(firstNumber({ countSum: "3822" })).toBe(3822);
    expect(firstNumber({ energy: { kcalSum: 412.5 } })).toBe(412.5);
    expect(firstNumber({})).toBeNull();
  });
});
