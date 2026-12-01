import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { removeRows, stubAtRow, tapRow } from "../src/index.js";

const marksArbitrary = fc
  .uniqueArray(fc.integer({ min: 0, max: 2000 }), { minLength: 1, maxLength: 8 })
  .map((rows) => [...rows].sort((a, b) => a - b).map((row) => ({ style: "tear" as const, row })));

const bitmapArbitrary = fc.integer({ min: 1, max: 60 }).chain((height) =>
  fc.uint8Array({ minLength: height * 2, maxLength: height * 2 }).map((data) => ({ width: 16, height, data })),
);

describe("stubAtRow and removeRows (Requirements 5.5, 5.7)", () => {
  test("stubAtRow is the last mark at or above the row, or null above the first", () => {
    fc.assert(
      fc.property(marksArbitrary, fc.integer({ min: 0, max: 2100 }), (marks, row) => {
        const found = stubAtRow(marks, row);
        const want = marks.reduce<number | null>((last, mark, index) => (mark.row <= row ? index : last), null);
        expect(found).toBe(want);
        if (row < marks[0]!.row) expect(found).toBeNull();
      }),
      { numRuns: 200 },
    );
  });

  test("removeRows takes out exactly [from, to) and closes the gap", () => {
    fc.assert(
      fc.property(
        bitmapArbitrary.chain((bitmap) =>
          fc.tuple(fc.integer({ min: 0, max: bitmap.height }), fc.integer({ min: 0, max: bitmap.height })).map(([a, b]) => ({ bitmap, from: Math.min(a, b), to: Math.max(a, b) })),
        ),
        ({ bitmap, from, to }) => {
          const out = removeRows(bitmap, from, to);
          expect(out.width).toBe(16);
          expect(out.height).toBe(bitmap.height - (to - from));
          expect(Array.from(out.data.subarray(0, from * 2))).toEqual(Array.from(bitmap.data.subarray(0, from * 2)));
          expect(Array.from(out.data.subarray(from * 2))).toEqual(Array.from(bitmap.data.subarray(to * 2)));
        },
      ),
      { numRuns: 200 },
    );
  });

  test("tapRow turns CSS pixels into dot rows with the scale and the device pixel ratio", () => {
    expect(tapRow(10, 2, 1)).toBe(5);
    expect(tapRow(10, 2, 2)).toBe(10);
    expect(tapRow(-4, 2, 1)).toBe(0);
  });
});
