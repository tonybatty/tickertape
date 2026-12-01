import { PROFILE_80MM, escposDriver } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { paperFromBytes } from "../src/index.js";
import { arbBandRows, arbBitmapOfWidth, arbDrawerOff, escposProfile, WIDTHS } from "./arbitraries.js";

// Feature: browser-printing, Property 5: The paper never exceeds the bytes consumed
// Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5

const arbCase = fc
  .constantFrom(...WIDTHS)
  .chain((width) => fc.tuple(arbBitmapOfWidth(width), arbBandRows, arbDrawerOff, fc.constant(width)));

describe("Property 5: The paper never exceeds the bytes consumed", () => {
  test("rows never decrease, never exceed the height, are 0 below the prefix and whole at the full length", () => {
    fc.assert(
      fc.property(arbCase, fc.integer({ min: 0, max: 1_000_000 }), ([bitmap, bandRows, drawerOff, width], seed) => {
        const profile = escposProfile(PROFILE_80MM, width, bandRows, drawerOff);
        const encoded = escposDriver.encode({ receipts: [bitmap] }, profile);
        expect(encoded.ok).toBe(true);
        if (!encoded.ok) return;
        const bytes = encoded.outputs[0]!;

        // All values for a short job, and a sample of 200 (with both ends) for a long one.
        const points: number[] = [];
        if (bytes.length < 3000) for (let i = 0; i <= bytes.length; i++) points.push(i);
        else {
          points.push(0, bytes.length);
          for (let i = 0; i < 198; i++) points.push((seed * 7919 + i * 104729) % (bytes.length + 1));
          points.sort((a, b) => a - b);
        }

        let last = 0;
        for (const consumed of points) {
          const paper = paperFromBytes(bytes, consumed, profile);
          expect(paper.ok).toBe(true);
          if (!paper.ok) return;
          const rows = paper.bitmap === null ? 0 : paper.bitmap.height;
          expect(rows).toBeGreaterThanOrEqual(last);
          expect(rows).toBeLessThanOrEqual(bitmap.height);
          if (consumed < 2 + drawerOff.length) expect(rows).toBe(0);
          if (consumed === bytes.length) expect(rows).toBe(bitmap.height);
          last = rows;
        }
      }),
      { numRuns: 100 },
    );
  });
});
