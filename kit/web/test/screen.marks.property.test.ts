import { cutMarks, escposDriver, layout, partialCutRows, render, type ReceiptDocument } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { paperFromBytes, toEscposProfile, type ScreenPrinter, type Transport } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { paperRows, printDocument, webProfile } from "./screen-helpers.js";
import { arbStubDocument, marksOf } from "./stubs.helpers.js";

const stopAfter = (limit: number) =>
  (printer: ScreenPrinter): Transport => {
    let sent = 0;
    return {
      id: printer.id,
      open: () => printer.open(),
      send: async (chunk) => (sent++ >= limit ? { ok: false, reason: "write-failed", acceptedBytes: printer.consumedBytes() } : printer.send(chunk)),
      close: () => printer.close(),
    };
  };

/** The same documents with every tear made a partial cut. */
const asPartial = (document: ReceiptDocument): ReceiptDocument =>
  JSON.parse(JSON.stringify(document).replace(/"style":"tear"/g, '"style":"partial"')) as ReceiptDocument;

// Feature: stub-additions, Property 11: A tear point shows only when the paper has fed to it
describe("Property 11: A tear point shows only when the paper has fed to it", () => {
  test("every tear point is at most shownRows, which is at most the rows of the consumed bytes", async () => {
    await fc.assert(
      fc.asyncProperty(arbStubDocument, fc.integer({ min: 0, max: 8 }), fc.integer({ min: 64, max: 2000 }), async (document, limit, chunkBytes) => {
        const profile = { ...webProfile({ width: 384 }), web: { ...webProfile({ width: 384 }).web, chunkBytes } };
        const marks = marksOf(document, profile);
        const printed = await printDocument({
          document,
          profile,
          clock: createFakeClock(),
          prepare: (printer) => printer.setCutMarks(marks),
          wrap: stopAfter(limit),
        });
        const shown = printed.printer.shownRows();
        for (const point of printed.printer.tearPoints()) expect(point.row).toBeLessThanOrEqual(shown);
        expect(shown).toBeLessThanOrEqual(paperRows(printed.bytes, printed.printer.consumedBytes(), profile));
      }),
      { numRuns: 100 },
    );
  });

  test("open() does not clear the marks", async () => {
    const profile = webProfile({ width: 384 });
    const document = fc.sample(arbStubDocument, { numRuns: 1, seed: 7 })[0]!;
    const marks = marksOf(document, profile);
    const first = await printDocument({ document, profile, clock: createFakeClock(), prepare: (printer) => printer.setCutMarks(marks) });
    expect(first.printer.tearPoints()).toEqual(marks);
    await first.printer.open();
    for (const chunk of [first.bytes]) await first.printer.send(chunk);
    await first.printer.close();
    expect(first.printer.tearPoints()).toEqual(marks);
  });

  test("paperFromBytes reads a job with Mid_Cuts at every stop point, with the whole rows before it", () => {
    fc.assert(
      fc.property(arbStubDocument, fc.double({ min: 0, max: 1, noNaN: true }), (raw, fraction) => {
        const document = asPartial(raw);
        const base = webProfile({ width: 384 });
        const profile = { ...base, printer: { ...base.printer, partialCut: true } };
        const laid = layout(document, profile.printer);
        if (!laid.ok) throw new Error(laid.message);
        const drawn = render(laid.page, profile.printer);
        if (!drawn.ok) throw new Error(drawn.error.message);
        const device = toEscposProfile(profile);
        if (!device.ok) throw new Error(device.error.message);
        const encoded = escposDriver.encode({ receipts: [drawn.bitmap], cuts: [partialCutRows(cutMarks(laid.page))] }, device.profile);
        if (!encoded.ok) throw new Error(encoded.error.message);
        const bytes = encoded.outputs[0]!;
        const consumed = Math.floor(fraction * bytes.length);
        const paper = paperFromBytes(bytes, consumed, device.profile);
        expect(paper.ok).toBe(true);
        if (!paper.ok || paper.bitmap === null) return;
        const stride = drawn.bitmap.width / 8;
        expect(Array.from(paper.bitmap.data)).toEqual(Array.from(drawn.bitmap.data.subarray(0, paper.bitmap.height * stride)));
      }),
      { numRuns: 100 },
    );
  });
});
