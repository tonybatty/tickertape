import fc from "fast-check";
import { expect, test } from "vitest";
import type { ReceiptDocument } from "../../src/types.js";
import { UNSUPPORTED_SAMPLE } from "./arbitraries.js";
import { makeFont } from "./fonts.js";
import { pageOf, profileOf } from "./layout.helpers.js";

// Feature: receipt-layout, Property 7: Unsupported characters are reported and placeholder-substituted

const piece = fc.oneof(fc.stringMatching(/^[a-z]{1,4}$/), fc.constantFrom(...UNSUPPORTED_SAMPLE));

test("Property 7: each Unsupported_Character gets one note and one cell", () => {
  fc.assert(
    fc.property(fc.array(piece, { minLength: 1, maxLength: 8 }), (pieces) => {
      const text = pieces.join("");
      const document = { version: 1, parts: [{ name: "textLine", text: [{ text, bold: false }] }] } as unknown as ReceiptDocument;
      const page = pageOf(document, profileOf(576, { font: makeFont() }));
      const unsupported = Array.from(text).filter((c) => (UNSUPPORTED_SAMPLE as readonly string[]).includes(c));
      const notes = page.layoutReport.filter((n) => n.kind === "unsupported-character");
      expect(notes.map((n) => n["character"])).toEqual(unsupported);
      expect(notes.every((n) => JSON.stringify(n.path) === JSON.stringify(["parts", 0]))).toBe(true);
      const printed = page.plainText.replace(/\s+$/, "");
      // One cell per source character, so the printed width equals the source length.
      expect(Array.from(printed).length).toBe(Array.from(text).length);
      for (const note of notes) expect(Array.from(text)[note["position"] as number]).toBe(note["character"]);
    }),
    { numRuns: 200 },
  );
});
