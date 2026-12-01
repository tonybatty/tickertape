import fc from "fast-check";
import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import { cutMarks, partialCutRows } from "../../src/raster/cut-marks.js";
import { escposDriver } from "../../src/raster/escpos.js";
import { render } from "../../src/raster/render.js";
import { device, styledDocumentArbitrary } from "./midcut.helpers.js";

// Feature: stub-additions, Property 9: The cut marks are the cuts
test("Property 9: The cut marks are the cuts", () => {
  fc.assert(
    fc.property(styledDocumentArbitrary(["full", "partial", "tear"]), (document) => {
      const profile = device("full", true);
      const laid = layout(document, profile.printer);
      if (!laid.ok) throw new Error(laid.message);
      const marks = cutMarks(laid.page);
      const styled = laid.page.placedItems.filter((item) => item.kind === "cut" && item.cutStyle !== undefined);
      expect(marks).toEqual(styled.map((item) => ({ style: item.cutStyle, row: item.y + item.height })));
      for (let i = 1; i < marks.length; i++) expect(marks[i]!.row).toBeGreaterThanOrEqual(marks[i - 1]!.row);
      const asked = JSON.stringify(document).split('"style":"partial"').length - 1;
      const tears = JSON.stringify(document).split('"style":"tear"').length - 1;
      expect(marks.filter((mark) => mark.style === "partial")).toHaveLength(asked);
      expect(marks.filter((mark) => mark.style === "tear")).toHaveLength(tears);
      expect(partialCutRows(marks)).toEqual(marks.filter((mark) => mark.style === "partial").map((mark) => mark.row));

      const drawn = render(laid.page, profile.printer);
      if (!drawn.ok) throw new Error(drawn.error.message);
      const rows = partialCutRows(marks);
      const encoded = escposDriver.encode({ receipts: [drawn.bitmap], cuts: [rows] }, profile);
      if (!encoded.ok) throw new Error(encoded.error.message);
      const decoded = escposDriver.decode(encoded.outputs[0]!, profile);
      if (!decoded.ok) throw new Error(decoded.error.message);
      expect(decoded.receipts[0]!.partialCutRows ?? []).toEqual(rows.filter((row) => row !== drawn.bitmap.height));
    }),
    { numRuns: 100 },
  );
});
