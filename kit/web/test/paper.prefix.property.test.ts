import { PROFILE_58MM, PROFILE_80MM, diffBitmaps, escposDriver, type Bitmap } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { paperFromBytes } from "../src/index.js";
import { arbBandRows, arbBitmapOfWidth, arbDrawerOff, escposProfile, WIDTHS } from "./arbitraries.js";

// Feature: browser-printing, Property 6: A part of the paper is a part of the receipt
// Validates: Requirement 5.6

const arbCase = fc
  .constantFrom(...WIDTHS)
  .chain((width) => fc.tuple(arbBitmapOfWidth(width, 120), arbBandRows, arbDrawerOff, fc.constant(width), fc.double({ min: 0, max: 1, noNaN: true })));

describe("Property 6: A part of the paper is a part of the receipt", () => {
  test("the rows returned equal the top rows of the whole Bitmap dot for dot", () => {
    fc.assert(
      fc.property(arbCase, ([bitmap, bandRows, drawerOff, width, fraction]) => {
        const profile = escposProfile(width === 384 ? PROFILE_58MM : PROFILE_80MM, width, bandRows, drawerOff);
        const encoded = escposDriver.encode({ receipts: [bitmap] }, profile);
        expect(encoded.ok).toBe(true);
        if (!encoded.ok) return;
        const bytes = encoded.outputs[0]!;
        const consumed = Math.floor(fraction * bytes.length);
        const paper = paperFromBytes(bytes, consumed, profile);
        expect(paper.ok).toBe(true);
        if (!paper.ok || paper.bitmap === null) return;
        const stride = width / 8;
        const top: Bitmap = { width, height: paper.bitmap.height, data: bitmap.data.slice(0, paper.bitmap.height * stride) };
        expect(diffBitmaps(top, paper.bitmap).equal).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
});
