import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { PAPER_PX_PER_MM, paperCssWidth } from "../src/index.js";

// Feature: receipt-paper-size, properties 1 and 2: the paper on screen has the proportions of real paper, at a believable size.

describe("paperCssWidth", () => {
  test("80 mm paper is 440 px with a 396 px print area of 576 dots, 4 mm each side", () => {
    expect(paperCssWidth(80, 576, 8)).toEqual({ paperPx: 440, printPx: 396 });
    expect((440 - 396) / 2 / PAPER_PX_PER_MM).toBe(4);
  });

  test("58 mm paper is 319 px with a 264 px print area of 384 dots", () => {
    expect(paperCssWidth(58, 384, 8)).toEqual({ paperPx: 319, printPx: 264 });
  });

  test("print area over paper width is the print mm over the paper mm, and the 80 mm paper is 400 to 460 px", () => {
    fc.assert(
      fc.property(fc.constantFrom(58 as const, 80 as const), fc.constantFrom(384, 512, 576), (paperMm, dots) => {
        const { paperPx, printPx } = paperCssWidth(paperMm, dots, 8);
        expect(Math.abs(printPx / paperPx - dots / 8 / paperMm)).toBeLessThan(1 / paperPx);
        if (paperMm === 80) {
          expect(paperPx).toBeGreaterThanOrEqual(400);
          expect(paperPx).toBeLessThanOrEqual(460);
        }
      }),
    );
  });
});
