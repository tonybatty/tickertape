import fc from "fast-check";
import { expect, test } from "vitest";
import { escposDriver } from "../../src/raster/escpos.js";
import { escposJobArbitrary, normalizeDevice } from "./escpos.helpers.js";

// Feature: stub-additions, Property 2: Absent options change nothing (bytes part)
test("Property 2 (bytes): empty cut lists give the same bytes as no cuts", () => {
  fc.assert(
    fc.property(escposJobArbitrary(3, 60), ({ device, job }) => {
      const profile = normalizeDevice(device);
      const plain = escposDriver.encode(job, profile);
      const empty = escposDriver.encode({ ...job, cuts: job.receipts.map(() => []) }, profile);
      expect(empty).toEqual(plain);
    }),
    { numRuns: 100 },
  );
});
