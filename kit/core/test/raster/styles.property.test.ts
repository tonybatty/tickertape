import fc from "fast-check";
import { expect, test } from "vitest";
import { createBitmap, getDot, type Bitmap } from "../../src/raster/bitmap.js";
import { bodyFace, smallFace, type Face } from "../../src/raster/fonts/faces.js";
import { drawText, PLAIN, slantShift, underlineThickness, type TextStyle } from "../../src/raster/text.js";

const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
const textArbitrary = fc.array(fc.constantFrom(...ascii), { minLength: 1, maxLength: 6 }).map((c) => c.join(""));
const faceArbitrary = fc.constantFrom<Face>(bodyFace, smallFace);
const scaleArbitrary = fc.integer({ min: 1, max: 4 });

const MARGIN = 40;

/** Draws into a Bitmap big enough that nothing is clipped. Returns the run's top left and size. */
function draw(face: Face, text: string, style: Partial<TextStyle>) {
  const scale = style.scale ?? 1;
  const width = Array.from(text).length * face.font.cellWidth * scale;
  const height = face.font.lineHeight * scale;
  const bitmap = createBitmap(width + MARGIN * 2, height);
  const result = drawText(bitmap, face, MARGIN, 0, text, { ...PLAIN, ...style });
  expect(result.ok).toBe(true);
  return { bitmap, width, height };
}

const dot = (b: Bitmap, x: number, y: number): number => getDot(b, MARGIN + x, y);

// Feature: raster-encoding, Property 6: Styles are exact in dots
test("Property 6: scale n repeats each dot n by n", () => {
  fc.assert(
    fc.property(faceArbitrary, textArbitrary, scaleArbitrary, fc.boolean(), (face, text, n, bold) => {
      const plain = draw(face, text, { bold });
      const scaled = draw(face, text, { bold, scale: n });
      expect([scaled.width, scaled.height]).toEqual([plain.width * n, plain.height * n]);
      for (let y = 0; y < scaled.height; y++) {
        for (let x = 0; x < scaled.width; x++) {
          expect(dot(scaled.bitmap, x, y)).toBe(dot(plain.bitmap, Math.floor(x / n), Math.floor(y / n)));
        }
      }
    }),
    { numRuns: 100 },
  );
});

test("Property 6: a slanted row is the plain row shifted by round((mid - row) / 4)", () => {
  fc.assert(
    fc.property(faceArbitrary, textArbitrary, scaleArbitrary, (face, text, n) => {
      const plain = draw(face, text, { scale: n });
      const slanted = draw(face, text, { scale: n, slant: true });
      for (let y = 0; y < plain.height; y++) {
        const shift = slantShift(y, plain.height);
        for (let x = -12; x < plain.width + 12; x++) {
          expect(dot(slanted.bitmap, x, y)).toBe(dot(plain.bitmap, x - shift, y));
        }
      }
    }),
    { numRuns: 100 },
  );
});

test("Property 6: an underline is solid across the whole run, spaces included, ending at the bottom row", () => {
  fc.assert(
    fc.property(faceArbitrary, textArbitrary, scaleArbitrary, (face, text, n) => {
      const plain = draw(face, text, { scale: n });
      const underlined = draw(face, text, { scale: n, underline: true });
      const thickness = underlineThickness(plain.height);
      for (let y = 0; y < plain.height; y++) {
        for (let x = 0; x < plain.width; x++) {
          const expected = y >= plain.height - thickness ? 1 : dot(plain.bitmap, x, y);
          expect(dot(underlined.bitmap, x, y)).toBe(expected);
        }
      }
      // Nothing outside the run.
      expect(dot(underlined.bitmap, -1, plain.height - 1)).toBe(0);
      expect(dot(underlined.bitmap, plain.width, plain.height - 1)).toBe(0);
    }),
    { numRuns: 100 },
  );
});

test("Property 6: inverse is the complement of the plain run inside its cells", () => {
  fc.assert(
    fc.property(faceArbitrary, textArbitrary, scaleArbitrary, (face, text, n) => {
      const plain = draw(face, text, { scale: n });
      const inverse = draw(face, text, { scale: n, inverse: true });
      for (let y = 0; y < plain.height; y++) {
        for (let x = 0; x < plain.width; x++) expect(dot(inverse.bitmap, x, y)).toBe(1 - dot(plain.bitmap, x, y));
        expect(dot(inverse.bitmap, -1, y)).toBe(0);
        expect(dot(inverse.bitmap, plain.width, y)).toBe(0);
      }
    }),
    { numRuns: 100 },
  );
});

test("Property 6: styles apply in the order bold, scale, slant, underline, inverse", () => {
  fc.assert(
    fc.property(faceArbitrary, textArbitrary, scaleArbitrary, (face, text, n) => {
      const all = draw(face, text, { bold: true, slant: true, underline: true, inverse: true, scale: n });
      const boldScaled = draw(face, text, { bold: true, scale: n });
      const thickness = underlineThickness(boldScaled.height);
      for (let y = 0; y < boldScaled.height; y++) {
        const shift = slantShift(y, boldScaled.height);
        for (let x = 0; x < boldScaled.width; x++) {
          // Bold, scale and slant build the glyph ink. The underline is not slanted. Inverse flips the lot.
          const ink = y >= boldScaled.height - thickness ? 1 : dot(boldScaled.bitmap, x - shift, y);
          expect(dot(all.bitmap, x, y)).toBe(1 - ink);
        }
      }
    }),
    { numRuns: 100 },
  );
});

test("Property 6: a scale that is not a whole number of 1 or more returns invalid-scale and draws nothing", () => {
  fc.assert(
    fc.property(
      fc.constantFrom(0, -1, 1.5, 2.5, Number.NaN, Number.POSITIVE_INFINITY, -0.5),
      faceArbitrary,
      (scale, face) => {
        const bitmap = createBitmap(100, 100);
        const before = Uint8Array.from(bitmap.data);
        const result = drawText(bitmap, face, 0, 0, "Hi", { ...PLAIN, scale });
        expect(result).toMatchObject({ ok: false, error: { code: "invalid-scale" } });
        expect(bitmap.data).toEqual(before);
      },
    ),
    { numRuns: 100 },
  );
});

test("an unsupported character returns unsupported-glyph naming it and draws nothing", () => {
  const bitmap = createBitmap(100, 40);
  const result = drawText(bitmap, bodyFace, 0, 0, "A\u{1F600}", PLAIN);
  expect(result).toMatchObject({ ok: false, error: { code: "unsupported-glyph" } });
  if (!result.ok) expect(result.error.message).toContain("\u{1F600}");
  expect(bitmap.data.every((byte) => byte === 0)).toBe(true);
});
