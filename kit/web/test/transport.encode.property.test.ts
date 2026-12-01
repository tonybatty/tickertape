import fc from "fast-check";
import { escposDriver, PROFILE_58MM, PROFILE_80MM, type Bitmap, type DeviceProfile } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { toEscposProfile } from "../src/index.js";

// Feature: browser-printing, Property 4: Printing always uses ESC/POS
// Validates: Requirement 2.6

// Stand-ins for the two Web_Device_Profiles, which task 3.2 adds. Task 3.2 swaps them for the real ones.
const sizedProfile = (base: DeviceProfile, width: number): DeviceProfile => ({
  ...base,
  printer: { ...base.printer, paperWidth: width, printHeadWidth: width },
});

const bitmapOf = (width: number) =>
  fc.integer({ min: 1, max: 40 }).chain((height) =>
    fc
      .uint8Array({ minLength: height * (width / 8), maxLength: height * (width / 8) })
      .map((data): Bitmap => ({ width, height, data })),
  );

describe("Property 4: Printing always uses ESC/POS", () => {
  for (const base of [PROFILE_80MM, PROFILE_58MM]) {
    for (const width of [384, 512, 576]) {
      test(`${base.name} at ${width} dots gives escpos-raster and bytes that start with ESC @`, () => {
        const converted = toEscposProfile(sizedProfile(base, width));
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
