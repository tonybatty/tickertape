import fc from "fast-check";
import { expect, test } from "vitest";
import { splitIntoBands } from "../../src/layout/image.js";
import type { PlacedItem } from "../../src/layout/types.js";
import { createBitmap, diffBitmaps, type Bitmap } from "../../src/raster/bitmap.js";
import { convertImage, drawImageItem, imageRowsAt, type ImageCache } from "../../src/raster/image.js";
import type { ImageData } from "../../src/types.js";
import { greyImage } from "./png.helpers.js";

const imageArbitrary = fc
  .record({
    w: fc.integer({ min: 1, max: 32 }),
    h: fc.integer({ min: 1, max: 32 }),
    seed: fc.integer({ min: 0, max: 1000 }),
    style: fc.constantFrom("noise", "gradient", "logo"),
  })
  .map(({ w, h, seed, style }) =>
    greyImage(w, h, (x, y) => {
      if (style === "gradient") return Math.floor(((x + y * 3 + seed) * 255) / (w + h * 3 + 1)) % 256;
      if (style === "logo") return (x + y + seed) % 7 < 3 ? 10 : 245;
      return (x * 73 + y * 151 + seed * 31) % 256;
    }),
  );

/** Draws an image as bands of at most `limit` rows, the way layout cuts it. */
function drawBanded(image: ImageData, width: number, limit: number): Bitmap {
  const rows = imageRowsAt(width, image);
  const target = createBitmap(width, rows);
  const cache: ImageCache = new Map();
  for (const { offset, size } of splitIntoBands(rows, limit)) {
    const item: PlacedItem = { kind: "image", x: 0, y: offset, width, height: size, offsetY: offset, image };
    const result = drawImageItem(target, item, cache);
    expect(result.ok).toBe(true);
  }
  return target;
}

// Feature: raster-encoding, Property 8: Image bands join without a seam and sizes are exact
test("Property 8: bands of any size join into the same dots as one piece", () => {
  fc.assert(
    fc.property(imageArbitrary, fc.integer({ min: 1, max: 64 }), fc.integer({ min: 1, max: 20 }), (image, width, limit) => {
      const whole = drawBanded(image, width, 10_000);
      const banded = drawBanded(image, width, limit);
      expect(diffBitmaps(whole, banded).equal).toBe(true);
    }),
    { numRuns: 100 },
  );
});

test("Property 8: the converted image has exactly the item width and the rows from the aspect ratio", () => {
  fc.assert(
    fc.property(imageArbitrary, fc.integer({ min: 1, max: 64 }), (image, width) => {
      const result = convertImage(image, width);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.bitmap.width).toBe(width);
      expect(result.bitmap.height).toBe(Math.max(1, Math.round((width * image.height) / image.width)));
    }),
    { numRuns: 100 },
  );
});

test("Property 8: converting the same image twice gives the same dots", () => {
  fc.assert(
    fc.property(imageArbitrary, fc.integer({ min: 1, max: 64 }), (image, width) => {
      const a = convertImage(image, width);
      const b = convertImage(image, width);
      expect(a.ok && b.ok).toBe(true);
      if (a.ok && b.ok) {
        expect(a.kind).toBe(b.kind);
        expect(diffBitmaps(a.bitmap, b.bitmap).equal).toBe(true);
      }
    }),
    { numRuns: 100 },
  );
});
