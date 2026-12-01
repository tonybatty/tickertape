import fc from "fast-check";
import { expect, test } from "vitest";
import { escposDriver } from "../../src/raster/escpos.js";
import { bitmapArbitrary } from "./escpos.helpers.js";
import { device } from "./midcut.helpers.js";

/** A list of rows with one fault in it, for a receipt of `height` rows. */
const badRows = (height: number): fc.Arbitrary<number[]> =>
  fc.oneof(
    fc.integer({ min: -5, max: 0 }).map((row) => [row]),
    fc.integer({ min: height + 1, max: height + 50 }).map((row) => [row]),
    fc.integer({ min: 1, max: height }).map((row) => [row, row]),
    fc.constant<number[]>(height >= 2 ? [2, 1] : [1, 1]),
    fc.double({ min: 1.1, max: Math.max(1.2, height - 0.1), noNaN: true }).filter((row) => !Number.isInteger(row)).map((row) => [row]),
  );

// Feature: stub-additions, Property 8: A bad cut is an error and never bytes
test("Property 8: bad cut rows give invalid-cuts with the receipt index", () => {
  fc.assert(
    fc.property(
      fc.array(bitmapArbitrary(384, 40), { minLength: 1, maxLength: 3 }).chain((receipts) =>
        fc.integer({ min: 0, max: receipts.length - 1 }).chain((bad) =>
          badRows(receipts[bad]!.height).map((rows) => ({ receipts, bad, rows })),
        ),
      ),
      ({ receipts, bad, rows }) => {
        const cuts = receipts.map((_, index) => (index === bad ? rows : []));
        const result = escposDriver.encode({ receipts, cuts }, device("full", true));
        expect(result.ok).toBe(false);
        if (!result.ok) {
          expect(result.error.code).toBe("invalid-cuts");
          expect(result.error.receiptIndex).toBe(bad);
          expect("outputs" in result).toBe(false);
        }
      },
    ),
    { numRuns: 100 },
  );
});

test("Property 8: a valid row on a profile without partialCut gives partial-cut-not-supported", () => {
  fc.assert(
    fc.property(bitmapArbitrary(384, 40, 2), (bitmap) => {
      const result = escposDriver.encode({ receipts: [bitmap], cuts: [[1]] }, device("full", false));
      expect(!result.ok && result.error.code).toBe("partial-cut-not-supported");
    }),
    { numRuns: 100 },
  );
});

const band = (rows: number): number[] => [0x1d, 0x76, 0x30, 0, 48, 0, rows, 0, ...new Array<number>(48 * rows).fill(0)];
const MID = [0x1d, 0x56, 0x42, 0x00];

test("Property 8: a misplaced or malformed Mid_Cut gives malformed-escpos with an offset and never throws", () => {
  const cases = fc.oneof(
    fc.constant({ bytes: [0x1b, 0x40, ...MID, ...band(1), 0x1d, 0x56, 0x00], flag: true }),
    fc.constant({ bytes: [0x1b, 0x40, ...band(1), 0x1b, 0x4a, 10, ...MID, ...band(1), 0x1d, 0x56, 0x00], flag: true }),
    fc.integer({ min: 1, max: 255 }).map((n) => ({ bytes: [0x1b, 0x40, ...band(1), 0x1d, 0x56, 0x42, n, ...band(1), 0x1d, 0x56, 0x00], flag: true })),
    fc.constant({ bytes: [0x1b, 0x40, ...band(1), ...MID, ...band(1), 0x1d, 0x56, 0x00], flag: false }),
    fc.constant({ bytes: [0x1b, 0x40, ...band(1), 0x1d, 0x56, 0x42], flag: true }),
  );
  fc.assert(
    fc.property(cases, ({ bytes, flag }) => {
      const result = escposDriver.decode(Uint8Array.from(bytes), device("full", flag));
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("malformed-escpos");
        expect(typeof result.error.offset).toBe("number");
      }
    }),
    { numRuns: 100 },
  );
});
