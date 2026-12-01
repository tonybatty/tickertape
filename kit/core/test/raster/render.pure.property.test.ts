import fc from "fast-check";
import { expect, test } from "vitest";
import type { Page, PlacedItem, PrinterProfile } from "../../src/layout/types.js";
import { render } from "../../src/raster/render.js";
import { pageFor, rasterDocumentArbitrary, rasterProfileArbitrary } from "./render.helpers.js";

/** Breaks a good Page in one way that render must report and not crash on. */
const breakers: readonly ((page: Page, profile: PrinterProfile) => { page: Page; profile: PrinterProfile })[] = [
  (page, profile) => ({ page: { ...page, placedItems: [...page.placedItems, { kind: "bar", x: profile.printHeadWidth - 1, y: 0, width: 5, height: 1 }] }, profile }),
  (page, profile) => ({ page: { ...page, placedItems: [...page.placedItems, { kind: "bar", x: -1, y: 0, width: 1, height: 1 }] }, profile }),
  (page, profile) => ({ page: { ...page, placedItems: [...page.placedItems, { kind: "bar", x: 0.5, y: 0, width: 1, height: 1 }] }, profile }),
  (page, profile) => ({ page: { ...page, placedItems: [...page.placedItems, { kind: "text", x: 0, y: 0, width: 24, height: 24, text: "A\u{1F600}" }] }, profile }),
  (page, profile) => ({ page: { ...page, placedItems: [...page.placedItems, { kind: "image", x: 0, y: 0, width: 4, height: 4 }] }, profile }),
  (page, profile) => ({ page: { ...page, placedItems: [...page.placedItems, { kind: "qr", x: 0, y: 0, width: 4, height: 4, data: "x" }] }, profile }),
  (page, profile) => ({ page, profile: { ...profile, font: { ...profile.font, cellWidth: 10, lineHeight: 20 } } }),
  (page, profile) => ({ page, profile: { ...profile, paperWidth: 100 } }),
  (page) => ({ page: { ...page, totalLengthMm: Number.NaN }, profile: { paperWidth: 384, dotsPerMm: 8, cutterMm: 0, bandLimit: 100, printHeadWidth: 384, font: { characters: new Set(["a"]), cellWidth: 12, lineHeight: 24 } } }),
];

// Feature: raster-encoding, Property 2: Render is pure and total
test("Property 2: render never throws, leaves its inputs alone and gives equal Bitmaps for equal inputs", () => {
  fc.assert(
    fc.property(
      rasterDocumentArbitrary,
      rasterProfileArbitrary,
      fc.option(fc.integer({ min: 0, max: breakers.length - 1 }), { nil: undefined }),
      (document, profile, which) => {
        const good = pageFor(document, profile);
        const { page, profile: used } = which === undefined ? { page: good, profile } : breakers[which]!(good, profile);
        const pageBefore = structuredClone(page);
        const profileBefore = structuredClone(used);

        const first = render(page, used);
        const second = render(page, used);

        expect(page).toEqual(pageBefore);
        expect(used).toEqual(profileBefore);
        expect(second).toEqual(first);
        if (which !== undefined && which !== 8) expect(first.ok).toBe(false);
      },
    ),
    { numRuns: 100 },
  );
});

test("Property 2: every break returns a Raster_Error with a code and a message", () => {
  fc.assert(
    fc.property(rasterDocumentArbitrary, rasterProfileArbitrary, fc.integer({ min: 0, max: breakers.length - 1 }), (document, profile, which) => {
      const { page, profile: used } = breakers[which]!(pageFor(document, profile), profile);
      const result = render(page, used);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(typeof result.error.code).toBe("string");
        expect(result.error.message.length).toBeGreaterThan(0);
      }
    }),
    { numRuns: 100 },
  );
});

export type { PlacedItem };
