import fc from "fast-check";
import { expect, test } from "vitest";
import { bodyFace, bodyFont, smallFace, smallFont } from "../../src/raster/fonts/faces.js";
import { render } from "../../src/raster/render.js";
import { pageFor, rasterDocumentArbitrary, rasterProfileArbitrary } from "./render.helpers.js";

// Feature: raster-encoding, Property 3: Layout and rendering agree on characters and cells
test("Property 3: a laid-out Page never makes render report an unsupported glyph or unknown font", () => {
  fc.assert(
    fc.property(rasterDocumentArbitrary, rasterProfileArbitrary, (document, profile) => {
      const result = render(pageFor(document, profile), profile);
      if (!result.ok) {
        // A Page with no length is the only failure allowed here.
        expect(result.error.code).toBe("invalid-bitmap");
      }
    }),
    { numRuns: 100 },
  );
});

test("Property 3: each text item is codePointCount * cellWidth wide and one line tall", () => {
  fc.assert(
    fc.property(rasterDocumentArbitrary, rasterProfileArbitrary, (document, profile) => {
      const page = pageFor(document, profile);
      for (const item of page.placedItems) {
        if (item.kind !== "text") continue;
        expect(item.width).toBe(Array.from(item.text ?? "").length * profile.font.cellWidth);
        expect(item.height).toBe(profile.font.lineHeight);
        const face = profile.font.cellWidth === bodyFont.cellWidth ? bodyFace : smallFace;
        for (const character of Array.from(item.text ?? "")) expect(face.glyphs.has(character), character).toBe(true);
      }
    }),
    { numRuns: 100 },
  );
});

test("Property 3: the Faces' Font values are what the profile carries", () => {
  expect(bodyFace.font).toBe(bodyFont);
  expect(smallFace.font).toBe(smallFont);
});
