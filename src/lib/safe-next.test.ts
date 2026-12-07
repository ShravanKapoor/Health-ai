import { expect, it } from "vitest";
import { safeNext } from "./safe-next";

it("keeps same-site paths and rejects others", () => {
  expect(safeNext("/onboarding")).toBe("/onboarding");
  expect(safeNext("//evil.com")).toBe("/dashboard");
  expect(safeNext("https://evil.com")).toBe("/dashboard");
  expect(safeNext("/\\evil.com")).toBe("/dashboard");
  expect(safeNext(undefined)).toBe("/dashboard");
});
