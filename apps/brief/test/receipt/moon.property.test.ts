// Feature: morning-paper, Property 21: The moon and the countdown are right
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { addDays } from "../../src/receipt/date.js";
import { SYNODIC_MONTH, moonPhase } from "../../src/receipt/moon.js";
import { FULL_MOONS_2026, NEW_MOONS_2026 } from "./almanac.js";

const PHASES = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
/** Days between an age and a target age, round the month. */
const off = (age: number, target: number) => {
  const d = Math.abs(age - target) % SYNODIC_MONTH;
  return Math.min(d, SYNODIC_MONTH - d);
};

describe("Property 21: The moon and the countdown are right", () => {
  it("is within one day of the published new and full moons of 2026", () => {
    for (const date of NEW_MOONS_2026) expect(off(moonPhase(date).ageDays, 0), date).toBeLessThanOrEqual(1);
    for (const date of FULL_MOONS_2026) expect(off(moonPhase(date).ageDays, SYNODIC_MONTH / 2), date).toBeLessThanOrEqual(1);
  });

  it("gives a lit share, one of eight names and an age in range for every date", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 40000 }), (n) => {
        const moon = moonPhase(addDays("1990-01-01", n));
        expect(moon.litPercent).toBeGreaterThanOrEqual(0);
        expect(moon.litPercent).toBeLessThanOrEqual(100);
        expect(PHASES).toContain(moon.phase);
        expect(moon.ageDays).toBeGreaterThanOrEqual(0);
        expect(moon.ageDays).toBeLessThan(SYNODIC_MONTH);
      }),
      { numRuns: 100 },
    );
  });
});
