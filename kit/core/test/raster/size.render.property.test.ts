import fc from "fast-check";
import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import type { Page } from "../../src/layout/types.js";
import { getDot } from "../../src/raster/bitmap.js";
import { bodyFont } from "../../src/raster/fonts/faces.js";
import { render } from "../../src/raster/render.js";
import type { ReceiptDocument } from "../../src/types.js";
import { CURRENT_VERSION } from "../../src/version.js";

const profile = { paperWidth: 384, dotsPerMm: 8, cutterMm: 5, bandLimit: 255, printHeadWidth: 384, font: bodyFont };

function draw(text: string, bold: boolean, size: number) {
  const document = { version: CURRENT_VERSION, parts: [{ name: "textLine", text: [{ text, bold }], size }] } as unknown as ReceiptDocument;
  const laid = layout(document, profile);
  if (!laid.ok) throw new Error(laid.message);
  const drawn = render(laid.page, profile);
  if (!drawn.ok) throw new Error(drawn.error.message);
  return drawn.bitmap;
}

// Feature: stub-additions, Property 3: Size 2 is the doubled dots of size 1
test("Property 3: Size 2 is the doubled dots of size 1", () => {
  fc.assert(
    fc.property(fc.stringMatching(/^[A-Za-z0-9.,!?]{1,16}$/), fc.boolean(), (text, bold) => {
      const one = draw(text, bold, 1);
      const two = draw(text, bold, 2);
      for (let y = 0; y < 48; y++) {
        for (let x = 0; x < 384; x++) {
          const want = getDot(one, x >> 1, y >> 1);
          expect(Boolean(getDot(two, x, y))).toBe(Boolean(want));
        }
      }
    }),
    { numRuns: 100 },
  );
});

test("a size-2 item whose box is too narrow gives item-out-of-bounds", () => {
  const page: Page = {
    placedItems: [{ kind: "text", x: 0, y: 0, width: 60, height: 48, scale: 2, text: "Hello" }],
    partSpans: [],
    totalLengthMm: 10,
    plainText: "",
    layoutReport: [],
  };
  const drawn = render(page, profile);
  expect(!drawn.ok && drawn.error.code).toBe("item-out-of-bounds");
});
