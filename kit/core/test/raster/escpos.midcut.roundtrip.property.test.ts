import fc from "fast-check";
import { expect, test } from "vitest";
import { diffBitmaps } from "../../src/raster/bitmap.js";
import { escposDriver } from "../../src/raster/escpos.js";
import { roundTrip } from "../../src/raster/round-trip.js";
import { cutJobArbitrary, device } from "./midcut.helpers.js";

// Feature: stub-additions, Property 7: Partial cuts survive the round trip
test("Property 7: Partial cuts survive the round trip", () => {
  fc.assert(
    fc.property(cutJobArbitrary, fc.constantFrom("full" as const, "partial" as const), (job, cutter) => {
      const profile = device(cutter, true);
      expect(roundTrip(escposDriver, job, profile)).toEqual({ ok: true });

      const encoded = escposDriver.encode(job, profile);
      if (!encoded.ok) throw new Error(encoded.error.message);
      const decoded = escposDriver.decode(encoded.outputs[0]!, profile);
      if (!decoded.ok) throw new Error(decoded.error.message);
      decoded.receipts.forEach((got, index) => {
        const original = job.receipts[index]!;
        expect(diffBitmaps(original, got.bitmap).equal).toBe(true);
        expect(got.ended).toBe("cut");
        const want = job.cuts[index]!.filter((row) => row !== original.height);
        if (want.length === 0) expect("partialCutRows" in got).toBe(false);
        else expect(got.partialCutRows).toEqual(want);
      });
    }),
    { numRuns: 100 },
  );
});

test("Property 7: roundTrip names the receipt when the decoded cuts differ", () => {
  // A Job that says it has a cut the bytes never had: encode without cuts, check against cuts.
  const job = { receipts: [{ width: 384, height: 4, data: new Uint8Array(48 * 4) }], cuts: [[2]] };
  const profile = device("full", true);
  const lying = {
    ...escposDriver,
    encode: (j: typeof job, p: typeof profile) => escposDriver.encode({ receipts: j.receipts }, p),
  };
  const result = roundTrip(lying as typeof escposDriver, job, profile);
  expect(result).toMatchObject({ ok: false, receiptIndex: 0 });
  if (!result.ok) expect(result.problem).toBe("receipt 0 had partial cuts at 2 but decoded none.");
});
