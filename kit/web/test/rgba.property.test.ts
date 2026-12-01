import { getDot } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { bitmapToRgba } from "../src/index.js";
import { arbBitmap } from "./arbitraries.js";

// Feature: browser-printing, Property 14: Dots become black and white pixels
// Validates: Requirement 7.7

describe("Property 14: Dots become black and white pixels", () => {
  test("length is rows * width * 4 and each pixel is black for ink and white for paper, opaque", () => {
    fc.assert(
      fc.property(arbBitmap, fc.nat(), (bitmap, pick) => {
        const rows = pick % (bitmap.height + 1);
        const rgba = bitmapToRgba(bitmap, rows);
        expect(rgba.length).toBe(rows * bitmap.width * 4);
        let wrong = 0;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < bitmap.width; x++) {
            const o = (y * bitmap.width + x) * 4;
            const shade = getDot(bitmap, x, y) === 1 ? 0 : 255;
            if (rgba[o] !== shade || rgba[o + 1] !== shade || rgba[o + 2] !== shade || rgba[o + 3] !== 255) wrong++;
          }
        }
        expect(wrong).toBe(0);
      }),
      { numRuns: 100 },
    );
  });
});
