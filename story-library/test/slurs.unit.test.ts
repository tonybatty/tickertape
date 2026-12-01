import { describe, expect, it } from "vitest";
import { SLUR_LIST } from "../src/data/slurs.js";

describe("SLUR_LIST", () => {
  it("has lower-case terms with no duplicates", () => {
    expect(SLUR_LIST.terms.length).toBeGreaterThan(0);
    for (const term of SLUR_LIST.terms) expect(term).toBe(term.toLowerCase());
    expect(new Set(SLUR_LIST.terms).size).toBe(SLUR_LIST.terms.length);
  });

  it("starts unread, with no exceptions", () => {
    expect(SLUR_LIST.reviewedBy).toBeNull();
    expect(SLUR_LIST.reviewedOn).toBeNull();
    expect(SLUR_LIST.exceptions).toEqual([]);
  });
});
