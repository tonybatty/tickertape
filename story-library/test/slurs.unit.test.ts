import { describe, expect, it } from "vitest";
import { SLUR_LIST } from "../src/data/slurs.js";

describe("SLUR_LIST", () => {
  it("has lower-case terms with no duplicates", () => {
    expect(SLUR_LIST.terms.length).toBeGreaterThan(0);
    for (const term of SLUR_LIST.terms) expect(term).toBe(term.toLowerCase());
    expect(new Set(SLUR_LIST.terms).size).toBe(SLUR_LIST.terms.length);
  });

  // Tony fills in reviewedBy and reviewedOn after reading the list, so this must hold before and
  // after that: both unset, or both set, with a real date.
  it("is either unread, or read by a named person on a real date", () => {
    if (SLUR_LIST.reviewedBy === null) {
      expect(SLUR_LIST.reviewedOn).toBeNull();
    } else {
      expect(SLUR_LIST.reviewedBy.trim().length).toBeGreaterThan(0);
      expect(SLUR_LIST.reviewedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(SLUR_LIST.reviewedOn as string))).toBe(false);
    }
    expect(Array.isArray(SLUR_LIST.exceptions)).toBe(true);
  });
});
