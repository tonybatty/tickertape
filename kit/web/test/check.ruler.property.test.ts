import { diffBitmaps, escposDriver, getDot } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { MUNBYN_ITPP047, toEscposProfile, withPrintWidth } from "../src/index.js";
import { RULER_FRAME_ROW, RULER_STEP, RULER_TICK_ROW, buildCheckBytes, checkProfile, rulerBitmap, rulerMarks } from "../check/check.js";

// Feature: printer-check, Properties 1 to 4
// Validates: Requirements 3.1 to 3.7, 5.1

const WIDTHS = [384, 512, 576] as const;
const arbWidth = fc.constantFrom(...WIDTHS);

function decodeRuler(width: number) {
  const bytes = buildCheckBytes("ruler", width);
  if (!bytes.ok) throw new Error(bytes.error.message);
  const profile = checkProfile("ruler", width);
  if (!profile.ok) throw new Error(profile.error.message);
  const device = toEscposProfile(profile.profile);
  if (!device.ok) throw new Error(device.error.message);
  const decoded = escposDriver.decode(bytes.bytes, device.profile);
  if (!decoded.ok) throw new Error(decoded.error.message);
  return { bytes: bytes.bytes, bitmap: decoded.receipts[0]!.bitmap, receipts: decoded.receipts };
}

const inkColumns = (bitmap: { width: number; data: Uint8Array; height: number }, row: number): number[] =>
  Array.from({ length: bitmap.width }, (_, x) => x).filter((x) => getDot(bitmap, x, row) === 1);

describe("the ruler", () => {
  test("Property 1: the last mark is 576 for MUNBYN_ITPP047 and 512 for its 512 setting", () => {
    const at576 = MUNBYN_ITPP047.printer.printHeadWidth;
    const sized = withPrintWidth(MUNBYN_ITPP047, 512);
    if (!sized.ok) throw new Error(sized.error.message);
    const at512 = sized.profile.printer.printHeadWidth;
    expect([at576, at512]).toEqual([576, 512]);
    for (const [width, last] of [[at576, 576], [at512, 512]] as const) {
      const { bitmap } = decodeRuler(width);
      const ink = inkColumns(bitmap, RULER_TICK_ROW);
      expect(Math.max(...ink) + 1, `the highest tick dot at ${width}`).toBe(last);
      expect(rulerMarks(width).at(-1)).toBe(last);
    }
  });

  test("Property 1: the highest ink dot of the tick row is the last dot, at every width", () => {
    fc.assert(
      fc.property(arbWidth, (width) => {
        const { bitmap } = decodeRuler(width);
        expect(Math.max(...inkColumns(bitmap, RULER_TICK_ROW))).toBe(width - 1);
        expect(rulerMarks(width).at(-1)).toBe(Math.floor(width / RULER_STEP) * RULER_STEP);
      }),
      { numRuns: 100 },
    );
  });

  test("Property 2: marks are 32 dots apart, and the tick row has ink on their two dots and nowhere else", () => {
    fc.assert(
      fc.property(arbWidth, (width) => {
        const marks = rulerMarks(width);
        expect(marks.length).toBe(width / RULER_STEP);
        marks.forEach((n, i) => expect(n).toBe((i + 1) * RULER_STEP));
        const { bitmap } = decodeRuler(width);
        expect(inkColumns(bitmap, RULER_TICK_ROW)).toEqual(marks.flatMap((n) => [n - 2, n - 1]));
      }),
      { numRuns: 100 },
    );
  });

  test("Property 3: the frame touches the first and last dot, and nothing else in its row is ink", () => {
    fc.assert(
      fc.property(arbWidth, (width) => {
        const { bitmap } = decodeRuler(width);
        expect(inkColumns(bitmap, RULER_FRAME_ROW)).toEqual([0, 1, width - 2, width - 1]);
      }),
      { numRuns: 100 },
    );
  });

  test("Property 4: the bytes start with ESC @, decode to the ruler, and end with a full cut", () => {
    fc.assert(
      fc.property(arbWidth, (width) => {
        const { bytes, bitmap, receipts } = decodeRuler(width);
        expect(Array.from(bytes.slice(0, 2))).toEqual([0x1b, 0x40]);
        expect(Array.from(bytes.slice(-3))).toEqual([0x1d, 0x56, 0x00]);
        expect(receipts.length).toBe(1);
        expect(diffBitmaps(bitmap, rulerBitmap(width)).equal).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
});
