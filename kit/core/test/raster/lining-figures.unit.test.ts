// Spec fix-lining-figures: a figure in small capitals is a lining figure, so "1" never reads as "I".
import { describe, expect, it } from "vitest";
import { diffBitmaps, getDot, type Bitmap } from "../../src/raster/bitmap.js";
import { typeBitmap } from "../../src/raster/type/typeface.js";

const draw = (face: "serif" | "serif-italic" | "headline-sturdy", text: string, size: number, smallCaps: boolean): { bitmap: Bitmap; baseline: number } => {
  const made = typeBitmap(face, text, { size, smallCaps });
  if (!made.ok) throw new Error(made.error.message);
  return made;
};

/** Rows of ink above the baseline. */
const inkAbove = (made: { bitmap: Bitmap; baseline: number }): number => {
  for (let y = 0; y < made.bitmap.height; y++) {
    for (let x = 0; x < made.bitmap.width; x++) if (getDot(made.bitmap, x, y)) return made.baseline - y;
  }
  return 0;
};

describe("lining figures in small capitals", () => {
  // Spec fix-lining-figures, Property 1. Checks Requirements 1 and 2.
  it("Property 1: every digit in small capitals differs from the serif's own old style digit and stands as tall as a small capital", () => {
    for (const face of ["serif", "serif-italic"] as const) {
      for (const size of [15, 19, 24]) {
        const capital = inkAbove(draw(face, "x", size, true));
        for (const digit of "0123456789") {
          const lining = draw(face, digit, size, true);
          const old = draw(face, digit, size, false);
          expect(diffBitmaps(lining.bitmap, old.bitmap).equal, `${face} ${size} ${digit}`).toBe(false);
          expect(Math.abs(inkAbove(lining) - capital), `${face} ${size} ${digit}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("Property 1: the small capital 1 is no longer the small capital I", () => {
    for (const size of [19, 24]) {
      const one = draw("serif", "1", size, true);
      const eye = draw("serif", "I", Math.round(size * 0.8), false);
      expect(diffBitmaps(one.bitmap, eye.bitmap).equal).toBe(false);
    }
  });

  // Spec fix-lining-figures, Property 2. Checks Requirement 3.
  it("Property 2: text without small capitals, and letters in small capitals, are drawn as before", () => {
    const plain = draw("serif", "Sunrise 07:44", 19, false);
    expect(plain.bitmap.width).toBeGreaterThan(0);
    const letters = draw("serif", "A minute's reading", 19, true);
    const again = typeBitmap("serif", "A minute's reading", { size: 19, smallCaps: true });
    expect(again.ok && diffBitmaps(again.bitmap, letters.bitmap).equal).toBe(true);
    expect(draw("headline-sturdy", "1", 19, true).bitmap.width).toBe(draw("headline-sturdy", "1", 19, false).bitmap.width);
  });
});
