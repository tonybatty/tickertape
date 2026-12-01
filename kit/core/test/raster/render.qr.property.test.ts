import fc from "fast-check";
import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import { getDot } from "../../src/raster/bitmap.js";
import { render } from "../../src/raster/render.js";
import type { ReceiptDocument } from "../../src/types.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { readQr } from "./qr.helpers.js";
import { rasterProfileArbitrary } from "./render.helpers.js";

// Text that mixes ASCII with accents, currency, CJK and an emoji, kept to 1 to 300 UTF-8 bytes.
const textArbitrary = fc
  .array(fc.oneof(fc.string({ minLength: 1, maxLength: 8 }), fc.constantFrom("é", "£", "€", "領", "😀", " ", "/", "?")), { minLength: 1, maxLength: 40 })
  .map((parts) => parts.join(""))
  .filter((text) => text.length > 0 && new TextEncoder().encode(text).length <= 300);

// Feature: raster-encoding, Property 9: A QR code decodes to its text
test("Property 9: a rendered QR code reads back as exactly its text, with a quiet zone and the laid-out size", () => {
  fc.assert(
    fc.property(textArbitrary, rasterProfileArbitrary, fc.integer({ min: 1, max: 4 }), (text, base, qrModuleDots) => {
      // The code needs room: use the widest paper, with the small face so columns do not matter.
      const profile = { ...base, paperWidth: 576, printHeadWidth: 576, contentWidth: 576, qrModuleDots };
      const document = { version: CURRENT_VERSION, parts: [{ name: "qrCode", data: text }] } as unknown as ReceiptDocument;
      const laid = layout(document, profile);
      expect(laid.ok).toBe(true);
      if (!laid.ok) return;
      const items = laid.page.placedItems.filter((i) => i.kind === "qr");
      expect(items.length).toBeGreaterThan(0);

      const result = render(laid.page, profile);
      expect(result.ok, result.ok ? "" : JSON.stringify(result.error)).toBe(true);
      if (!result.ok) return;

      const { modules, moduleDots, x } = items[0]!;
      const side = (modules! + 8) * moduleDots!;
      expect(items.reduce((sum, i) => sum + i.height, 0)).toBe(side);
      expect(items[0]!.width).toBe(side);
      // Quiet zone: four modules of paper on every side of the symbol.
      const quiet = 4 * moduleDots!;
      const top = items[0]!.y;
      for (let d = 0; d < side; d++) {
        for (let q = 0; q < quiet; q++) {
          expect(getDot(result.bitmap, x + d, top + q)).toBe(0);
          expect(getDot(result.bitmap, x + d, top + side - 1 - q)).toBe(0);
          expect(getDot(result.bitmap, x + q, top + d)).toBe(0);
          expect(getDot(result.bitmap, x + side - 1 - q, top + d)).toBe(0);
        }
      }
      expect(readQr(result.bitmap, Math.ceil(4 / moduleDots!))).toBe(text);
    }),
    { numRuns: 100 },
  );
});
