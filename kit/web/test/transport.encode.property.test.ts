import fc from "fast-check";
import { escposDriver, type Bitmap } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { GENERIC_58MM, MUNBYN_ITPP047, toEscposProfile, withPrintWidth } from "../src/index.js";

// Feature: browser-printing, Property 4: Printing always uses ESC/POS
// Validates: Requirement 2.6

const bitmapOf = (width: number) =>
  fc.integer({ min: 1, max: 40 }).chain((height) =>
    fc
      .uint8Array({ minLength: height * (width / 8), maxLength: height * (width / 8) })
      .map((data): Bitmap => ({ width, height, data })),
  );

describe("Property 4: Printing always uses ESC/POS", () => {
  for (const base of [MUNBYN_ITPP047, GENERIC_58MM]) {
    for (const width of [384, 512, 576]) {
      test(`${base.name} at ${width} dots gives escpos-raster and bytes that start with ESC @`, () => {
        const sized = withPrintWidth(base, width);
        expect(sized.ok).toBe(true);
        if (!sized.ok) return;
        const converted = toEscposProfile(sized.profile);
        expect(converted.ok).toBe(true);
        if (!converted.ok) return;
        expect(converted.profile.driver).toBe("escpos-raster");
        fc.assert(
          fc.property(bitmapOf(width), (bitmap) => {
            const encoded = escposDriver.encode({ receipts: [bitmap] }, converted.profile);
            expect(encoded.ok).toBe(true);
            if (!encoded.ok) return;
            const bytes = encoded.outputs[0]!;
            expect(bytes[0]).toBe(0x1b);
            expect(bytes[1]).toBe(0x40);
          }),
          { numRuns: 100 },
        );
      });
    }
  }
});
