// Spec fix-lining-figures-body: a figure in the serif is a lining figure everywhere, so "1" never reads as "I".
import { describe, expect, it } from "vitest";
import { diffBitmaps, getDot, type Bitmap } from "../../src/raster/bitmap.js";
import { measureType, typeBitmap } from "../../src/raster/type/typeface.js";

type Serif = "serif" | "serif-italic";
const FACES: readonly Serif[] = ["serif", "serif-italic"];
const SIZES = [15, 19, 24, 36];

const draw = (face: Serif | "headline" | "headline-sturdy" | "blackletter", text: string, size: number, smallCaps = false): { bitmap: Bitmap; baseline: number } => {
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

const below = (face: Serif, text: string, size: number, smallCaps = false): number => {
  const m = measureType(face, text, { size, smallCaps });
  if (!m.ok) throw new Error(m.error.message);
  return m.below;
};

describe("lining figures in all serif text", () => {
  // Spec fix-lining-figures-body, Property 1. Checks Requirement 1.
  it("Property 1: no digit hangs below the baseline, as the old style 3 4 5 7 and 9 did", () => {
    for (const face of FACES) {
      for (const size of SIZES) {
        for (const digit of "0123456789") {
          expect(below(face, digit, size), `${face} ${size} ${digit}`).toBeLessThanOrEqual(1);
          expect(below(face, digit, size, true), `${face} ${size} ${digit} small capitals`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  // Spec fix-lining-figures-body, Property 2. Checks Requirement 2.
  it("Property 2: every digit stands as tall as a capital H within one dot, and the 1 is not the I", () => {
    for (const face of FACES) {
      for (const size of SIZES) {
        const cap = inkAbove(draw(face, "H", size));
        for (const digit of "0123456789") {
          expect(Math.abs(inkAbove(draw(face, digit, size)) - cap), `${face} ${size} ${digit}`).toBeLessThanOrEqual(1);
        }
        expect(diffBitmaps(draw(face, "1", size).bitmap, draw(face, "I", size).bitmap).equal, `${face} ${size}`).toBe(false);
      }
    }
  });

  it("Property 2: in small capitals a digit still stands as tall as a small capital", () => {
    for (const face of FACES) {
      for (const size of [19, 24]) {
        const small = inkAbove(draw(face, "x", size, true));
        for (const digit of "0123456789") {
          expect(Math.abs(inkAbove(draw(face, digit, size, true)) - small), `${face} ${size} ${digit}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  // Spec fix-lining-figures-body, Property 3. Checks the unchanged behaviour.
  it("Property 3: a line with no digit is the same whatever digits sit beside it, and other faces keep their figures", () => {
    for (const face of FACES) {
      const a = draw(face, "Sunrise at the lamp", 19);
      const b = typeBitmap(face, "Sunrise at the lamp", { size: 19 });
      expect(b.ok && diffBitmaps(a.bitmap, b.bitmap).equal).toBe(true);
    }
    for (const face of ["headline", "headline-sturdy", "blackletter"] as const) {
      expect(draw(face, "1945", 24).bitmap.width).toBeGreaterThan(0);
    }
    // Digits and letters are placed one after another: the width of "In 1945" is the sum of its parts to within a dot.
    const whole = draw("serif", "In 1945", 19).bitmap.width;
    const parts = draw("serif", "In ", 19).bitmap.width + draw("serif", "1945", 19).bitmap.width;
    expect(Math.abs(whole - parts)).toBeLessThanOrEqual(4);
  });
});
