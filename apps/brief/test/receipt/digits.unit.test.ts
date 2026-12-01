import { describe, expect, it } from "vitest";
import { DIGIT_PATTERNS } from "../../src/receipt/digits.js";

describe("digit patterns", () => {
  it("has a distinct 5 by 7 pattern with at least 5 ink dots for each digit", () => {
    const seen = new Set<string>();
    for (let d = 1; d <= 9; d++) {
      const p = DIGIT_PATTERNS[d]!;
      expect(p).toHaveLength(7);
      for (const row of p) expect(row).toMatch(/^[.#]{5}$/);
      expect(p.join("").split("#").length - 1).toBeGreaterThanOrEqual(5);
      seen.add(p.join(""));
    }
    expect(seen.size).toBe(9);
  });
});
