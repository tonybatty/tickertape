import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { settleTop } from "../src/settle.js";

// Feature: story-dispenser, Property 19: The paper scrolls to the top of the receipt. Validates: Requirements 8.2, 8.6
describe("Property 19: The paper scrolls to the top of the receipt", () => {
  const n = fc.integer({ min: -100000, max: 100000 });
  it("is never below 0, puts the receipt `gap` below the top, and settles in one step", () => {
    fc.assert(
      fc.property(n, fc.nat(100000), fc.nat(200), (receiptTop, scrollTop, gap) => {
        const next = settleTop({ receiptTop, scrollTop, gap });
        expect(next).toBeGreaterThanOrEqual(0);
        if (scrollTop + receiptTop - gap >= 0) expect(receiptTop - (next - scrollTop)).toBe(gap);
        // After the page moved, the receipt's top is where the result put it.
        const moved = receiptTop - (next - scrollTop);
        expect(settleTop({ receiptTop: moved, scrollTop: next, gap })).toBe(next);
      }),
      { numRuns: 200 },
    );
  });

  it("handles the example cases", () => {
    expect(settleTop({ receiptTop: 12, scrollTop: 300, gap: 12 })).toBe(300);
    expect(settleTop({ receiptTop: 500, scrollTop: 40, gap: 12 })).toBe(528);
    expect(settleTop({ receiptTop: -900, scrollTop: 100, gap: 12 })).toBe(0);
  });
});
