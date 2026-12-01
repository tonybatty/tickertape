import fc from "fast-check";
import { expect, test } from "vitest";
import { assemblePage } from "../../src/layout/page.js";
import { barArbitrary, cutArbitrary, imageArbitrary, listArbitrary, qrCodeArbitrary, tableArbitrary, textLineArbitrary, fontArbitrary } from "./arbitraries.js";
import { hasNote, normalized, profileOf, rowsOf } from "./layout.helpers.js";

// Feature: receipt-layout, Property 18: Wider paper never grows a Part's height, absent reporting

const partArbitrary = fc.oneof(textLineArbitrary, barArbitrary, tableArbitrary, listArbitrary, imageArbitrary, qrCodeArbitrary, cutArbitrary);
const heightOf = (rows: readonly { height: number }[]) => rows.reduce((sum, row) => sum + row.height, 0);

test("Property 18: wider paper never grows a Part's height, absent reporting", () => {
  fc.assert(
    fc.property(partArbitrary, fontArbitrary, fc.constantFrom(384, 512, 576), fc.constantFrom(384, 512, 576), (part, font, a, b) => {
      fc.pre(a <= b);
      const narrow = rowsOf([part], normalized(profileOf(a, { font })));
      const wide = rowsOf([part], normalized(profileOf(b, { font })));
      // A scaled-down picture or QR code, a dropped column, a cut-off cell and a QR code that did not fit
      // on the narrow paper are all allowed to grow; Property 32 bounds the picture.
      const reported = hasNote(narrow.notes, ["column-dropped", "truncated", "image-scaled", "qr-scaled", "qr-unfit"]);
      const fills = (part as { name: string; fill?: boolean }).fill === true;
      fc.pre(!reported && !fills);
      expect(heightOf(wide.rows)).toBeLessThanOrEqual(heightOf(narrow.rows));
    }),
    { numRuns: 400 },
  );
});

test("a Page assembled from those Rows keeps the same height", () => {
  const rows = rowsOf([{ name: "textLine", text: [{ text: "hello", bold: false }] }], normalized(profileOf(384)));
  expect(assemblePage(rows.rows, rows.spans, normalized(profileOf(384)), []).totalLengthMm).toBe(24 / 8 + 5);
});
