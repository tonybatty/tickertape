import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { paperGeometry } from "../src/index.js";

// Feature: browser-printing, Property 13: Dots are whole pixels and margins match the profile
// Validates: Requirements 7.1, 7.2, 7.3

describe("Property 13: Dots are whole pixels and margins match the profile", () => {
  test("scale is whole, the largest that fits (or 1), and margins follow the formula", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(384, 512, 576),
        fc.constantFrom(58, 80),
        fc.integer({ min: 6, max: 12 }),
        fc.integer({ min: 100, max: 6000 }),
        (width, paperMm, dotsPerMm, available) => {
          const g = paperGeometry(width, paperMm, dotsPerMm, available);
          expect(Number.isInteger(g.scale)).toBe(true);
          expect(g.scale).toBeGreaterThanOrEqual(1);
          if (g.scale > 1) expect(g.scale * g.paperWidthDots).toBeLessThanOrEqual(available);
          expect((g.scale + 1) * g.paperWidthDots).toBeGreaterThan(available);
          const margin = Math.max(0, Math.floor((paperMm * dotsPerMm - width) / 2));
          expect(g.marginLeftDots).toBe(margin);
          expect(g.marginRightDots).toBe(margin);
          expect(g.paperWidthDots).toBe(Math.max(width, paperMm * dotsPerMm));
        },
      ),
      { numRuns: 100 },
    );
  });

  test("the named cases", () => {
    expect(paperGeometry(576, 80, 8, 1000)).toMatchObject({ marginLeftDots: 32, marginRightDots: 32 });
    // The MUNBYN at a 512 print width.
    expect(paperGeometry(512, 80, 8, 1000)).toMatchObject({ marginLeftDots: 64, marginRightDots: 64 });
    expect(paperGeometry(384, 58, 8, 1000)).toMatchObject({ marginLeftDots: 40, marginRightDots: 40 });
  });

  test("when even a scale of 1 does not fit, the scale is 1", () => {
    expect(paperGeometry(576, 80, 8, 100).scale).toBe(1);
  });
});
