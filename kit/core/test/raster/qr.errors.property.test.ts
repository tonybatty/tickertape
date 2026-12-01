import fc from "fast-check";
import { expect, test } from "vitest";
import { QR_CAPACITY_L } from "../../src/layout/qr.js";
import type { PlacedItem } from "../../src/layout/types.js";
import { createBitmap } from "../../src/raster/bitmap.js";
import { drawQrItem } from "../../src/raster/qr.js";

const blank = () => createBitmap(2000, 2000);
const inkCount = (data: Uint8Array): number => data.reduce((sum, byte) => sum + byte.toString(2).replace(/0/g, "").length, 0);

function item(data: string, modules: number, moduleDots = 1): PlacedItem {
  const side = (modules + 8) * moduleDots;
  return { kind: "qr", x: 0, y: 0, width: side, height: side, data, modules, moduleDots, offsetY: 0 };
}

// Feature: raster-encoding, Property 10: Too much QR data is a clear error
test("Property 10: 2954 or more bytes is qr-too-much-data with both numbers, and nothing is drawn", () => {
  fc.assert(
    fc.property(fc.integer({ min: 2954, max: 4000 }), fc.integer({ min: 1, max: 40 }), (bytes, version) => {
      const target = blank();
      const result = drawQrItem(target, item("a".repeat(bytes), 17 + 4 * version));
      expect(result).toMatchObject({ ok: false, error: { code: "qr-too-much-data" } });
      if (!result.ok) {
        expect(result.error.message).toContain(String(bytes));
        expect(result.error.message).toContain("2953");
      }
      expect(inkCount(target.data)).toBe(0);
    }),
    { numRuns: 100 },
  );
});

test("Property 10: modules too small for the data is an error with the byte count, and nothing is drawn", () => {
  fc.assert(
    fc.property(fc.integer({ min: 2, max: 40 }), fc.integer({ min: 1, max: 20 }), (version, extra) => {
      const capacity = QR_CAPACITY_L[version - 2]!; // what the previous version holds
      const bytes = capacity + extra;
      fc.pre(bytes > QR_CAPACITY_L[version - 2]! && bytes <= 2953);
      // Choose a version smaller than the smallest that holds `bytes`.
      const smallest = QR_CAPACITY_L.findIndex((c) => c >= bytes) + 1;
      const tooSmall = smallest - 1;
      const target = blank();
      const result = drawQrItem(target, item("a".repeat(bytes), 17 + 4 * tooSmall));
      expect(result).toMatchObject({ ok: false, error: { code: "qr-too-much-data" } });
      if (!result.ok) expect(result.error.message).toContain(String(bytes));
      expect(inkCount(target.data)).toBe(0);
    }),
    { numRuns: 100 },
  );
});

test("Property 10: modules not of the form 17 + 4v is qr-size-mismatch, and nothing is drawn", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: -20, max: 220 }).filter((m) => !(Number.isInteger((m - 17) / 4) && (m - 17) / 4 >= 1 && (m - 17) / 4 <= 40)),
      (modules) => {
        const target = blank();
        const result = drawQrItem(target, { ...item("hello", 21), modules });
        expect(result).toMatchObject({ ok: false, error: { code: "qr-size-mismatch" } });
        expect(inkCount(target.data)).toBe(0);
      },
    ),
    { numRuns: 100 },
  );
});
