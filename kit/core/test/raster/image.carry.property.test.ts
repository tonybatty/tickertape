import fc from "fast-check";
import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import type { ImageData, ReceiptDocument } from "../../src/types.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { imageArbitrary, printerProfileArbitrary, targetedPartArbitrary } from "../layout/arbitraries.js";

/** Every image Part in document order, looking inside groups and list items. */
function imagesIn(parts: readonly unknown[]): ImageData[] {
  const found: ImageData[] = [];
  for (const raw of parts) {
    const part = raw as { name: string; image?: ImageData; children?: unknown[]; items?: unknown[] };
    if (part.name === "image" && part.image !== undefined) found.push(part.image);
    if (Array.isArray(part.children)) found.push(...imagesIn(part.children));
    if (Array.isArray(part.items)) found.push(...imagesIn(part.items));
  }
  return found;
}

// Wraps parts in a group so images sit at more than one depth.
const documentArbitrary = fc
  .array(fc.oneof(targetedPartArbitrary, imageArbitrary), { minLength: 1, maxLength: 5 })
  .chain((parts) =>
    fc.array(imageArbitrary, { minLength: 0, maxLength: 2 }).map((inner) => {
      const grouped = inner.length === 0 ? parts : [...parts, { name: "group", children: inner }];
      return { version: CURRENT_VERSION, parts: grouped } as unknown as ReceiptDocument;
    }),
  );

// Feature: raster-encoding, Property 21: Image items carry their picture
test("Property 21: Image items carry their picture", () => {
  fc.assert(
    fc.property(documentArbitrary, printerProfileArbitrary, (document, profile) => {
      const result = layout(document, profile);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      for (const item of result.page.placedItems) {
        if (item.kind !== "image") expect(item.image).toBeUndefined();
      }

      // Bands of one Part are consecutive and share one object. A new object starts the next Part.
      const groups: ImageData[] = [];
      for (const item of result.page.placedItems) {
        if (item.kind !== "image") continue;
        expect(item.image).toBeDefined();
        if (groups[groups.length - 1] !== item.image) groups.push(item.image!);
      }
      expect(groups).toEqual(imagesIn(document.parts));
      // The Page keeps no reference into the input document.
      const inputs = new Set<ImageData>(imagesIn(document.parts));
      for (const image of groups) expect(inputs.has(image)).toBe(false);
    }),
    { numRuns: 200 },
  );
});
