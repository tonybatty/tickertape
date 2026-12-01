import fc from "fast-check";
import { expect, test } from "vitest";
import { TEAR_ROW_DOTS } from "../../src/layout/cut.js";
import { layout } from "../../src/layout/layout.js";
import type { PrinterProfile } from "../../src/layout/types.js";
import { getDot } from "../../src/raster/bitmap.js";
import { escposDriver } from "../../src/raster/escpos.js";
import { tearLineBitmap } from "../../src/raster/escpos-encode.js";
import { bodyFont } from "../../src/raster/fonts/faces.js";
import { validateDeviceProfile } from "../../src/raster/profile.js";
import { render } from "../../src/raster/render.js";
import type { ReceiptDocument } from "../../src/types.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { parseEscpos } from "./escpos-parse.js";

const text = { name: "textLine", text: [{ text: "Milk", bold: false }] };

/** A document of text lines with `tears` tear cuts at random places, some inside groups. */
const documentArbitrary = fc
  .array(fc.record({ tear: fc.boolean(), inGroup: fc.boolean() }), { minLength: 1, maxLength: 8 })
  .map((specs) => ({
    tears: specs.filter((spec) => spec.tear).length,
    parts: specs.map(({ tear, inGroup }) => {
      const part = tear ? { name: "cut", style: "tear" } : text;
      return inGroup ? { name: "group", children: [text, part] } : part;
    }),
  }));

const printer = (width: number): PrinterProfile => ({
  paperWidth: width,
  dotsPerMm: 8,
  cutterMm: 5,
  bandLimit: 255,
  printHeadWidth: width === 512 ? 576 : width,
  font: bodyFont,
});

const removeTears = (parts: unknown[]): unknown[] =>
  parts
    .filter((part) => !(typeof part === "object" && part !== null && (part as { style?: string }).style === "tear"))
    .map((part) => {
      const group = part as { name: string; children?: unknown[] };
      return group.children ? { ...group, children: removeTears(group.children) } : part;
    });

// Feature: stub-additions, Property 4: A tear prints only its dashes
test("Property 4: A tear prints only its dashes", () => {
  fc.assert(
    fc.property(documentArbitrary, fc.constantFrom(384, 512, 576), fc.constantFrom("none", "full", "partial"), ({ tears, parts }, width, cutter) => {
      const profile = printer(width);
      const doc = (list: unknown[]) => ({ version: CURRENT_VERSION, parts: list }) as unknown as ReceiptDocument;
      const laid = layout(doc(parts), profile);
      if (!laid.ok) throw new Error(laid.message);
      const without = layout(doc(removeTears(parts)), profile);
      if (!without.ok) throw new Error(without.message);
      expect(Math.round((laid.page.totalLengthMm - without.page.totalLengthMm) * 8)).toBe(tears * TEAR_ROW_DOTS);

      const drawn = render(laid.page, profile);
      if (!drawn.ok) throw new Error(drawn.error.message);
      const items = laid.page.placedItems.filter((item) => item.kind === "cut");
      expect(items).toHaveLength(tears);
      for (const item of items) {
        expect(item.cutStyle).toBe("tear");
        expect(item.height).toBe(TEAR_ROW_DOTS);
        const dashes = tearLineBitmap(item.width);
        for (let y = 0; y < item.height; y++) {
          for (let x = 0; x < item.width; x++) {
            expect(getDot(drawn.bitmap, item.x + x, item.y + y)).toBe(getDot(dashes, x, y));
          }
        }
      }

      const device = validateDeviceProfile({ name: "t", printer: profile, driver: "escpos-raster", cutter });
      if (!device.ok) throw new Error(device.error.message);
      const encoded = escposDriver.encode({ receipts: [drawn.bitmap] }, device.profile);
      if (!encoded.ok) throw new Error(encoded.error.message);
      const cuts = parseEscpos(encoded.outputs[0]!).filter((command) => command.type === "cut");
      expect(cuts).toHaveLength(cutter === "none" ? 0 : 1);
    }),
    { numRuns: 100 },
  );
});
