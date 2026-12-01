import fc from "fast-check";
import { expect, test } from "vitest";
import { checkBitmap, createBitmap, fillRect, getDot, setDot } from "../../src/raster/bitmap.js";

type Op =
  | { kind: "dot"; x: number; y: number; ink: boolean }
  | { kind: "rect"; x: number; y: number; w: number; h: number; ink: boolean };

const opArbitrary: fc.Arbitrary<Op> = fc.oneof(
  fc.record({
    kind: fc.constant("dot" as const),
    x: fc.integer({ min: -3, max: 40 }),
    y: fc.integer({ min: -3, max: 30 }),
    ink: fc.boolean(),
  }),
  fc.record({
    kind: fc.constant("rect" as const),
    x: fc.integer({ min: -10, max: 40 }),
    y: fc.integer({ min: -10, max: 30 }),
    w: fc.integer({ min: 0, max: 30 }),
    h: fc.integer({ min: 0, max: 30 }),
    ink: fc.boolean(),
  }),
);

// Supports Requirement 1.1 and 1.4 (no feature property number: this is the Bitmap model check).
test("Bitmap writes match a plain 2D array model and keep padding at 0", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 40 }),
      fc.integer({ min: 1, max: 30 }),
      fc.array(opArbitrary, { maxLength: 30 }),
      (width, height, ops) => {
        const bitmap = createBitmap(width, height);
        const model = Array.from({ length: height }, () => new Array<number>(width).fill(0));
        for (const op of ops) {
          if (op.kind === "dot") {
            setDot(bitmap, op.x, op.y, op.ink);
            if (op.x >= 0 && op.y >= 0 && op.x < width && op.y < height) model[op.y]![op.x] = op.ink ? 1 : 0;
          } else {
            fillRect(bitmap, op.x, op.y, op.w, op.h, op.ink);
            for (let y = op.y; y < op.y + op.h; y++) {
              for (let x = op.x; x < op.x + op.w; x++) {
                if (x >= 0 && y >= 0 && x < width && y < height) model[y]![x] = op.ink ? 1 : 0;
              }
            }
          }
        }
        expect(checkBitmap(bitmap).ok).toBe(true);
        for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) expect(getDot(bitmap, x, y)).toBe(model[y]![x]);
      },
    ),
    { numRuns: 100 },
  );
});
