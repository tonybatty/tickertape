// Feature: real-paper, Property 8. Every line of small text on the paper has capitals 9 dots tall or more, at 80 and 58 mm.
import type { Bitmap } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { creditText, dressFor, italicBlock, sectionLabel, smallText } from "../../src/receipt/broadsheet/pictures.js";

/** Rows from the first to the last row with ink. */
function inkSpan(bitmap: Bitmap): number {
  const stride = Math.ceil(bitmap.width / 8);
  let first = -1;
  let last = -1;
  for (let y = 0; y < bitmap.height; y++) {
    for (let i = 0; i < stride; i++) {
      if (bitmap.data[y * stride + i] !== 0) {
        if (first < 0) first = y;
        last = y;
        break;
      }
    }
  }
  return first < 0 ? 0 : last - first + 1;
}

describe.each([
  ["80 mm", 576 - 16],
  ["58 mm", 384 - 16],
])("%s paper", (_name, width) => {
  for (const haunt of [false, true]) {
    const d = dressFor(width, haunt);
    it(`credit, small, italic and label lines are 9 dots or more${haunt ? " (Haunt)" : ""}`, () => {
      expect(inkSpan(creditText(d, "HHH").bitmap)).toBeGreaterThanOrEqual(9);
      expect(inkSpan(smallText(d, "HHH").bitmap)).toBeGreaterThanOrEqual(9);
      expect(inkSpan(smallText(d, "HHH", d.width, "left", true).bitmap)).toBeGreaterThanOrEqual(9);
      expect(inkSpan(italicBlock(d, "HHH", 15, 1).bitmap)).toBeGreaterThanOrEqual(9);
      expect(inkSpan(sectionLabel(d, "HHH"))).toBeGreaterThanOrEqual(9);
    });
  }
});
