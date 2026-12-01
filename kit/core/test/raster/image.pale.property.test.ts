import fc from "fast-check";
import { expect, test } from "vitest";
import { getDot, type Bitmap } from "../../src/raster/bitmap.js";
import { classifyImage, convertImage, decodeImage, lumaToDots, resampleLuma, type ImageKind } from "../../src/raster/image.js";
import { greyFromPixels } from "./png.helpers.js";

const inkShare = (b: Bitmap): number => {
  let ink = 0;
  for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) ink += getDot(b, x, y);
  return ink / (b.width * b.height);
};

const sizeArbitrary = fc.record({ w: fc.integer({ min: 1, max: 32 }), h: fc.integer({ min: 1, max: 32 }) });
const pixelsOf = (min: number, max: number) =>
  sizeArbitrary.chain(({ w, h }) =>
    fc.array(fc.integer({ min, max }), { minLength: w * h, maxLength: w * h }).map((pixels) => ({ w, h, pixels })),
  );
const targetWidth = fc.integer({ min: 1, max: 64 });

// Feature: raster-encoding, Property 7: A pale image never becomes a slab
test("Property 7: an image of pixels 224 or brighter prints at most 20% ink, and none when all are 255", () => {
  fc.assert(
    fc.property(pixelsOf(224, 255), targetWidth, ({ w, h, pixels }, width) => {
      const result = convertImage(greyFromPixels(w, h, pixels), width);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(inkShare(result.bitmap)).toBeLessThanOrEqual(0.2);
    }),
    { numRuns: 100 },
  );
  fc.assert(
    fc.property(sizeArbitrary, targetWidth, ({ w, h }, width) => {
      const result = convertImage(greyFromPixels(w, h, new Array<number>(w * h).fill(255)), width);
      expect(result.ok && inkShare(result.bitmap)).toBe(0);
    }),
    { numRuns: 100 },
  );
});

test("Property 7: every kind keeps a pale image light, even when a kind is forced", () => {
  const kinds: ImageKind[] = ["flat", "lineart", "photo"];
  fc.assert(
    fc.property(
      fc.record({ w: fc.integer({ min: 16, max: 40 }), h: fc.integer({ min: 16, max: 40 }) }).chain(({ w, h }) =>
        fc.array(fc.integer({ min: 224, max: 255 }), { minLength: w * h, maxLength: w * h }).map((pixels) => ({ w, h, pixels })),
      ),
      fc.constantFrom(...kinds),
      ({ w, h, pixels }, kind) => {
        const luma = Uint8Array.from(pixels);
        expect(inkShare(lumaToDots(luma, w, h, kind))).toBeLessThanOrEqual(0.2);
      },
    ),
    { numRuns: 100 },
  );
});

test("Property 7: an image of very dark pixels prints mostly ink", () => {
  fc.assert(
    fc.property(pixelsOf(0, 31), targetWidth, ({ w, h, pixels }, width) => {
      const result = convertImage(greyFromPixels(w, h, pixels), width);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(inkShare(result.bitmap)).toBeGreaterThanOrEqual(0.8);
    }),
    { numRuns: 100 },
  );
});

test("Property 7: a pale drawing with a few dark strokes keeps the strokes and a white page", () => {
  fc.assert(
    fc.property(fc.integer({ min: 24, max: 48 }), fc.integer({ min: 24, max: 48 }), (w, h) => {
      // Pale background (240) with a dark diagonal line.
      const pixels = Array.from({ length: w * h }, (_, i) => (i % w === Math.floor(i / w) % w ? 20 : 240));
      const image = greyFromPixels(w, h, pixels);
      const decoded = decodeImage(image);
      expect(decoded.ok).toBe(true);
      if (!decoded.ok) return;
      expect(classifyImage(decoded.luma)).not.toBe("photo");
      const result = convertImage(image, w);
      expect(result.ok).toBe(true);
      if (result.ok) {
        const share = inkShare(result.bitmap);
        expect(share).toBeGreaterThan(0);
        expect(share).toBeLessThan(0.2);
      }
    }),
    { numRuns: 100 },
  );
});

test("resampling keeps a flat image flat", () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 255 }), sizeArbitrary, targetWidth, fc.integer({ min: 1, max: 64 }), (value, { w, h }, toW, toH) => {
      const out = resampleLuma(new Uint8Array(w * h).fill(value), w, h, toW, toH);
      expect(out.length).toBe(toW * toH);
      expect(out.every((v) => v === value)).toBe(true);
    }),
    { numRuns: 100 },
  );
});
