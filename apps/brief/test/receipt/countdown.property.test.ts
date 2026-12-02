// Feature: morning-paper, Property 21: The moon and the countdown are right
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { countdown, countdownLine } from "../../src/receipt/countdown.js";
import { addDays, dayNumber } from "../../src/receipt/date.js";

describe("Property 21: The moon and the countdown are right", () => {
  it("counts to Halloween, then Christmas Eve, then next Halloween", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 40000 }), (n) => {
        const date = addDays("2000-01-01", n);
        const [y, m, d] = date.split("-").map(Number) as [number, number, number];
        const c = countdown(date);
        expect(c.nights).toBeGreaterThanOrEqual(0);
        const md = m * 100 + d;
        if (md <= 1031) expect(c).toEqual({ target: "Halloween", nights: dayNumber(`${y}-10-31`) - dayNumber(date) });
        else if (md <= 1224) expect(c).toEqual({ target: "Christmas Eve", nights: dayNumber(`${y}-12-24`) - dayNumber(date) });
        else expect(c).toEqual({ target: "Halloween", nights: dayNumber(`${y + 1}-10-31`) - dayNumber(date) });
      }),
      { numRuns: 100 },
    );
  });

  it("says tonight for 0 nights and 1 night for 1", () => {
    expect(countdownLine("2026-10-31")).toBe("Tonight is Halloween.");
    expect(countdownLine("2026-12-24")).toBe("Tonight is Christmas Eve.");
    expect(countdownLine("2026-10-30")).toBe("1 night until Halloween.");
    expect(countdownLine("2026-12-01")).toBe("23 nights until Christmas Eve.");
  });
});
