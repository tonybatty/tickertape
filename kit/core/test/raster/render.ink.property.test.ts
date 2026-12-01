import fc from "fast-check";
import { expect, test } from "vitest";
import { createBitmap, diffBitmaps, fillRect } from "../../src/raster/bitmap.js";
import { render } from "../../src/raster/render.js";
import { lightDocumentArbitrary, pageFor, rasterProfileArbitrary } from "./render.helpers.js";

// Feature: raster-encoding, Property 4: Ink stays inside placed items
test("Property 4: every ink dot is inside some item's box", () => {
  fc.assert(
    fc.property(lightDocumentArbitrary, rasterProfileArbitrary, (document, profile) => {
      const page = pageFor(document, profile);
      const result = render(page, profile);
      fc.pre(result.ok);
      if (!result.ok) return;
      const { bitmap } = result;
      // Mark every item's box, then check that no ink lies outside the marks.
      const covered = createBitmap(bitmap.width, bitmap.height);
      for (const i of page.placedItems) fillRect(covered, i.x, i.y, i.width, i.height, true);
      bitmap.data.forEach((byte, index) => {
        if ((byte & ~covered.data[index]!) !== 0) {
          const y = Math.floor(index / Math.ceil(bitmap.width / 8));
          throw new Error(`Ink outside every item in row ${y}.`);
        }
      });
    }),
    { numRuns: 100 },
  );
});

test("Property 4: drawing the items one at a time and OR-ing gives the same Bitmap", () => {
  fc.assert(
    fc.property(lightDocumentArbitrary, rasterProfileArbitrary, (document, profile) => {
      const page = pageFor(document, profile);
      // Each item is drawn again on its own, so very long Pages are left out to keep a hundred runs quick.
      fc.pre(page.placedItems.length <= 40);
      const whole = render(page, profile);
      fc.pre(whole.ok);
      if (!whole.ok) return;
      const combined = createBitmap(whole.bitmap.width, whole.bitmap.height);
      for (const item of page.placedItems) {
        const single = render({ ...page, placedItems: [item] }, profile);
        expect(single.ok).toBe(true);
        if (single.ok) single.bitmap.data.forEach((byte, i) => (combined.data[i]! |= byte));
      }
      expect(diffBitmaps(combined, whole.bitmap).equal).toBe(true);
    }),
    { numRuns: 100 },
  );
});
