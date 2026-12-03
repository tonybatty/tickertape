// Spec fix-centre-paper, Property 2: the Tear_Line sits in the middle of its width, still 8 on and 8 off.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getDot } from "../../src/raster/bitmap.js";
import { tearLineBitmap } from "../../src/raster/escpos-encode.js";

describe("the Tear_Line is centred", () => {
  it("Property 2: the blank before the first dash and after the last differ by at most one dot, and the dashes are 8 on, 8 off", () => {
    fc.assert(
      fc.property(fc.integer({ min: 16, max: 640 }), (width) => {
        const tear = tearLineBitmap(width);
        const row = Array.from({ length: width }, (_, x) => Boolean(getDot(tear, x, 3)));
        expect(Array.from({ length: width }, (_, x) => Boolean(getDot(tear, x, 4)))).toEqual(row);
        const first = row.indexOf(true);
        const last = row.lastIndexOf(true);
        expect(Math.abs(first - (width - 1 - last)), `width ${width}`).toBeLessThanOrEqual(1);
        // Every run of ink and every gap between them is 8 dots, except a dash cut short at an end.
        const runs: number[] = [];
        let run = 1;
        for (let x = first + 1; x <= last; x++) {
          if (row[x] === row[x - 1]) run++;
          else {
            runs.push(run);
            run = 1;
          }
        }
        runs.push(run);
        expect(runs.slice(1, -1).every((r) => r === 8), `width ${width}: ${runs.join(",")}`).toBe(true);
      }),
    );
  });

  it("leaves 4 dots each side at 384 and 576 dots", () => {
    for (const width of [384, 576]) {
      const tear = tearLineBitmap(width);
      expect(Boolean(getDot(tear, 3, 3))).toBe(false);
      expect(Boolean(getDot(tear, 4, 3))).toBe(true);
      expect(Boolean(getDot(tear, width - 5, 3))).toBe(true);
      expect(Boolean(getDot(tear, width - 4, 3))).toBe(false);
    }
  });
});
