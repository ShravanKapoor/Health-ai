import { describe, expect, it } from "vitest";
import { memoryHit } from "./rate-limit-core";

describe("memoryHit", () => {
  it("allows up to max hits in a window, then blocks", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(memoryHit("t:a", 3, 60, t + i)).toBe(true);
    expect(memoryHit("t:a", 3, 60, t + 10)).toBe(false);
  });
  it("starts a fresh window once the old one ends", () => {
    const t = 2_000_000;
    memoryHit("t:b", 1, 1, t);
    expect(memoryHit("t:b", 1, 1, t + 10)).toBe(false);
    expect(memoryHit("t:b", 1, 1, t + 1001)).toBe(true);
  });
  it("keeps different keys apart", () => {
    const t = 3_000_000;
    expect(memoryHit("t:c", 1, 60, t)).toBe(true);
    expect(memoryHit("t:d", 1, 60, t)).toBe(true);
  });
});
