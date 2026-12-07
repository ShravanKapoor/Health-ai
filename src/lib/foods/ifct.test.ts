import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { searchIfct } from "./ifct-search";

describe("IFCT search", () => {
  it("finds Indian ingredients by English or Hindi names", () => {
    expect(searchIfct("atta")[0].name).toMatch(/atta/i);
    expect(searchIfct("bajra")[0].name).toBe("Bajra");
    expect(searchIfct("paneer")[0].kcal).toBeGreaterThan(200);
  });
});
