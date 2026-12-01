import fc from "fast-check";
import { expect, test } from "vitest";
import { diffBitmaps } from "../../src/raster/bitmap.js";
import { escposDriver } from "../../src/raster/escpos.js";
import { tearLineBitmap } from "../../src/raster/escpos-encode.js";
import { escposJobArbitrary, normalizeDevice } from "./escpos.helpers.js";

// Feature: raster-encoding, Property 11: ESC/POS encode then decode returns the original
test("Property 11: with a cutter, decode returns the same Bitmaps, each ended by a cut", () => {
  fc.assert(
    fc.property(escposJobArbitrary(5, 700), fc.constantFrom("full" as const, "partial" as const), ({ device, job }, cutter) => {
      const profile = normalizeDevice({ ...device, cutter });
      const encoded = escposDriver.encode(job, profile);
      expect(encoded.ok).toBe(true);
      if (!encoded.ok) return;
      const decoded = escposDriver.decode(encoded.outputs[0]!, profile);
      expect(decoded.ok).toBe(true);
      if (!decoded.ok) return;
      expect(decoded.receipts.length).toBe(job.receipts.length);
      decoded.receipts.forEach((receipt, i) => {
        expect(diffBitmaps(job.receipts[i]!, receipt.bitmap).equal).toBe(true);
        expect(receipt.ended).toBe("cut");
        expect(receipt.feedDots).toBe(0);
      });
    }),
    { numRuns: 100 },
  );
});

test("Property 11: with no cutter, each Bitmap comes back followed by the Tear_Line and the feed", () => {
  fc.assert(
    fc.property(escposJobArbitrary(5, 400), ({ device, job }) => {
      const profile = normalizeDevice({ ...device, cutter: "none" });
      const encoded = escposDriver.encode(job, profile);
      expect(encoded.ok).toBe(true);
      if (!encoded.ok) return;
      const decoded = escposDriver.decode(encoded.outputs[0]!, profile);
      expect(decoded.ok).toBe(true);
      if (!decoded.ok) return;
      expect(decoded.receipts.length).toBe(job.receipts.length);
      const tear = tearLineBitmap(profile.printer.printHeadWidth);
      decoded.receipts.forEach((receipt, i) => {
        const original = job.receipts[i]!;
        expect(receipt.bitmap.height).toBe(original.height + tear.height);
        expect(receipt.bitmap.data.slice(0, original.data.length)).toEqual(original.data);
        expect(receipt.bitmap.data.slice(original.data.length)).toEqual(tear.data);
        expect(receipt.ended).toBe("feed");
        expect(receipt.feedDots).toBe(Math.round(profile.escpos.tearFeedMm * profile.printer.dotsPerMm));
      });
    }),
    { numRuns: 100 },
  );
});
