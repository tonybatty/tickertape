import { diffBitmaps, type Bitmap } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { TILE_ROWS, tileBitmap, tileCount } from "../src/index.js";

// Feature: browser-printing, Property 12: Tiles cover the paper exactly
// Validates: Requirements 7.4, 7.5, 7.6

describe("Property 12: Tiles cover the paper exactly", () => {
  test("tileCount is ceil(h / 2000), each Tile is at most 2000 rows and the Tiles joined equal the Bitmap", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 12000 }), fc.integer({ min: 1, max: 4 }), fc.nat(255), (height, stride, fill) => {
        const width = stride * 8;
        const data = new Uint8Array(height * stride);
        for (let i = 0; i < data.length; i++) data[i] = (i * 31 + fill) & 0xff;
        const bitmap: Bitmap = { width, height, data };

        const count = tileCount(height);
        expect(count).toBe(Math.ceil(height / 2000));
        const joined = new Uint8Array(data.length);
        let at = 0;
        let rows = 0;
        for (let i = 0; i < count; i++) {
          const tile = tileBitmap(bitmap, i);
          expect(tile.width).toBe(width);
          expect(tile.height).toBeGreaterThan(0);
          expect(tile.height).toBeLessThanOrEqual(TILE_ROWS);
          joined.set(tile.data, at);
          at += tile.data.length;
          rows += tile.height;
        }
        expect(rows).toBe(height);
        expect(diffBitmaps({ width, height, data: joined }, bitmap).equal).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
});
