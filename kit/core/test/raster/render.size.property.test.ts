import fc from "fast-check";
import { expect, test } from "vitest";
import { createContext, layoutParts, rootMetrics } from "../../src/layout/parts.js";
import { validateProfile } from "../../src/layout/profile.js";
import { render } from "../../src/raster/render.js";
import { pageFor, rasterDocumentArbitrary, rasterProfileArbitrary } from "./render.helpers.js";

// Feature: raster-encoding, Property 1: Bitmap dimensions match the page exactly
test("Property 1: the Bitmap is printHeadWidth wide and round(totalLengthMm * dotsPerMm) tall", () => {
  fc.assert(
    fc.property(rasterDocumentArbitrary, rasterProfileArbitrary, (document, profile) => {
      const page = pageFor(document, profile);
      // A Page with no length (for example one cut and a cutter of 0 mm) has no dots, so it cannot be a Bitmap.
      fc.pre(Math.round(page.totalLengthMm * profile.dotsPerMm) >= 1);
      const result = render(page, profile);
      expect(result.ok, result.ok ? "" : JSON.stringify(result.error)).toBe(true);
      if (!result.ok) return;
      expect(result.bitmap.width).toBe(profile.printHeadWidth);
      expect(result.bitmap.height).toBe(Math.round(page.totalLengthMm * profile.dotsPerMm));
    }),
    { numRuns: 100 },
  );
});

test("Property 1: the height equals the Row heights plus the trailing feed, counted from the Rows", () => {
  fc.assert(
    fc.property(rasterDocumentArbitrary, rasterProfileArbitrary, (document, profile) => {
      const checked = validateProfile(profile);
      if (!checked.ok) throw new Error(checked.message);
      const normal = checked.profile;
      const { rows } = layoutParts(document.parts, "parts", rootMetrics(normal), createContext(normal));
      const total = rows.reduce((sum, row) => sum + row.height, 0);
      const last = rows[rows.length - 1];
      const expected = total + (last?.isCut ? 0 : normal.cutterMm * normal.dotsPerMm);

      fc.pre(expected >= 1);
      const result = render(pageFor(document, profile), profile);
      expect(result.ok, result.ok ? "" : JSON.stringify(result.error)).toBe(true);
      if (result.ok) expect(result.bitmap.height).toBe(expected);
    }),
    { numRuns: 100 },
  );
});
