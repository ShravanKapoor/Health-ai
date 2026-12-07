import { describe, expect, it } from "vitest";
import { parsePhrase } from "./parse";

describe("parsePhrase", () => {
  it("splits items and reads amounts", () => {
    expect(parsePhrase("I had two eggs and a banana")).toEqual([{ text: "egg", qty: 2, grams: undefined }, { text: "banana", qty: 1, grams: undefined }]);
  });
  it("reads digits, grams and halves", () => {
    expect(parsePhrase("3 rotis, 150 g paneer, half cup rice")).toEqual([
      { text: "roti", qty: 3, grams: undefined },
      { text: "paneer", qty: 1, grams: 150 },
      { text: "rice", qty: 0.5, grams: undefined },
    ]);
  });
  it("drops empty parts", () => {
    expect(parsePhrase("and, ,")).toEqual([]);
  });
});
