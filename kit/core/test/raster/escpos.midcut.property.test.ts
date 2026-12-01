import fc from "fast-check";
import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import { cutMarks, partialCutRows } from "../../src/raster/cut-marks.js";
import { escposDriver } from "../../src/raster/escpos.js";
import { render } from "../../src/raster/render.js";
import type { CutterMode } from "../../src/raster/profile.js";
import type { ReceiptDocument } from "../../src/types.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { parseEscpos } from "./escpos-parse.js";
import { device, styledDocumentArbitrary } from "./midcut.helpers.js";

function bytesFor(document: ReceiptDocument, cutter: CutterMode, partialCut: boolean) {
  const profile = device(cutter, partialCut);
  const laid = layout(document, profile.printer);
  if (!laid.ok) throw new Error(laid.message);
  const drawn = render(laid.page, profile.printer);
  if (!drawn.ok) throw new Error(drawn.error.message);
  const marks = cutMarks(laid.page);
  const encoded = escposDriver.encode({ receipts: [drawn.bitmap], cuts: [partialCutRows(marks)] }, profile);
  if (!encoded.ok) throw new Error(encoded.error.message);
  return { commands: parseEscpos(encoded.outputs[0]!), marks, height: drawn.bitmap.height };
}

// Feature: stub-additions, Property 6: A full cut is never used where tear or partial was asked
test("Property 6: A full cut is never used where tear or partial was asked", () => {
  fc.assert(
    fc.property(styledDocumentArbitrary(["full", "partial", "tear"]), fc.constantFrom("full" as const, "partial" as const), (document, cutter) => {
      const { commands, marks, height } = bytesFor(document, cutter, true);
      const cuts = commands.filter((command) => command.type === "cut");
      const ends = cuts.filter((command) => command.type === "cut" && command.mode !== 0x42);
      expect(ends).toHaveLength(1);
      expect(commands[commands.length - 1]).toBe(ends[0]);
      const wanted = marks.filter((mark) => mark.style === "partial" && mark.row < height).length;
      expect(cuts.length - 1).toBe(wanted);
    }),
    { numRuns: 100 },
  );
});

test("Property 6: full and tear cuts with no cutter give no GS V command at all", () => {
  fc.assert(
    fc.property(styledDocumentArbitrary(["full", "tear"]), (document) => {
      const { commands } = bytesFor(document, "none", false);
      expect(commands.some((command) => command.type === "cut")).toBe(false);
    }),
    { numRuns: 100 },
  );
});
