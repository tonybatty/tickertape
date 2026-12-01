import { getDot } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { rulerReading } from "../src/index.js";
import { arbBitmap } from "./arbitraries.js";

// Feature: browser-printing, Property 16: The ruler reads true
// Validates: Requirements 10.1, 10.3

describe("Property 16: The ruler reads true", () => {
  test("length and ink match a plain count and never decrease as rows grow", () => {
    fc.assert(
      fc.property(arbBitmap, fc.integer({ min: 6, max: 12 }), fc.nat(), fc.nat(), (bitmap, dotsPerMm, a, b) => {
        const low = Math.min(a, b) % (bitmap.height + 1);
        const high = Math.max(a, b) % (bitmap.height + 1);
        const [first, second] = low <= high ? [low, high] : [high, low];
        const count = (rows: number): number => {
          let ink = 0;
          for (let y = 0; y < rows; y++) for (let x = 0; x < bitmap.width; x++) ink += getDot(bitmap, x, y);
          return ink;
        };
        const r1 = rulerReading(bitmap, first, dotsPerMm);
        const r2 = rulerReading(bitmap, second, dotsPerMm);
        expect(r1.lengthCm).toBeCloseTo(first / dotsPerMm / 10, 10);
        expect(r1.inkMetres).toBeCloseTo(count(first) / (dotsPerMm * 1000), 10);
        expect(r2.lengthCm).toBeGreaterThanOrEqual(r1.lengthCm);
        expect(r2.inkMetres).toBeGreaterThanOrEqual(r1.inkMetres);
      }),
      { numRuns: 100 },
    );
  });
});
