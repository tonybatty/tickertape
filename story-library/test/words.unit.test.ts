import { describe, expect, it } from "vitest";
import { SHELF_TARGET, countWords, shelfFor } from "../src/words.js";

describe("countWords", () => {
  it("counts a hyphenated word as one", () => {
    expect(countWords("stylus-of-iron")).toBe(1);
  });
  it("splits on an em dash", () => {
    expect(countWords("it\u2014and he")).toBe(3);
  });
  it("counts nothing in an empty text or in dashes", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("\u2014 \u2014 \u2014")).toBe(0);
  });
  it("counts accented letters and digits", () => {
    expect(countWords("caf\u00e9 1903 na\u00efve")).toBe(3);
  });
});

describe("shelfFor", () => {
  it("has the right boundaries", () => {
    expect(shelfFor(250)).toBe(1);
    expect(shelfFor(251)).toBe(3);
    expect(shelfFor(750)).toBe(3);
    expect(shelfFor(751)).toBe(5);
    expect(shelfFor(1250)).toBe(5);
    expect(shelfFor(1251)).toBeNull();
  });
  it("has a target of ten", () => {
    expect(SHELF_TARGET).toBe(10);
  });
});
