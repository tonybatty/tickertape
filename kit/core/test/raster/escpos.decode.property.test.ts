import fc from "fast-check";
import { expect, test } from "vitest";
import { escposDriver } from "../../src/raster/escpos.js";
import { escposJobArbitrary, normalizeDevice } from "./escpos.helpers.js";

// Feature: raster-encoding, Property 17: Decoders reject bad bytes and never throw (ESC/POS part)
test("Property 17: random bytes give a result and never throw", () => {
  fc.assert(
    fc.property(escposJobArbitrary(1, 5), fc.uint8Array({ maxLength: 300 }), ({ device }, bytes) => {
      const result = escposDriver.decode(bytes, normalizeDevice(device));
      expect(typeof result.ok).toBe("boolean");
      if (!result.ok) expect(result.error.code).toBe("malformed-escpos");
    }),
    { numRuns: 100 },
  );
});

test("Property 17: random bytes that start like a job still never throw", () => {
  fc.assert(
    fc.property(escposJobArbitrary(1, 5), fc.uint8Array({ maxLength: 200 }), ({ device }, tail) => {
      const bytes = Uint8Array.from([0x1b, 0x40, ...tail]);
      const result = escposDriver.decode(bytes, normalizeDevice(device));
      expect(typeof result.ok).toBe("boolean");
    }),
    { numRuns: 100 },
  );
});

test("Property 17: valid output cut off at any length is malformed-escpos inside the input, or a clean shorter job", () => {
  fc.assert(
    fc.property(escposJobArbitrary(3, 40), fc.double({ min: 0, max: 1, noNaN: true }), ({ device, job }, fraction) => {
      const profile = normalizeDevice({ ...device, cutter: "full" });
      const encoded = escposDriver.encode(job, profile);
      expect(encoded.ok).toBe(true);
      if (!encoded.ok) return;
      const bytes = encoded.outputs[0]!;
      const cut = Math.floor(fraction * (bytes.length - 1));
      const result = escposDriver.decode(bytes.slice(0, cut), profile);
      // A cut ends mid-Band, mid-header or before a cut command, which is an error. The one exception is
      // a cut exactly after a whole receipt, which decodes to fewer receipts.
      if (result.ok) {
        expect(result.receipts.length).toBeLessThan(job.receipts.length);
      } else {
        expect(result.error.code).toBe("malformed-escpos");
        expect(result.error.offset).toBeGreaterThanOrEqual(0);
        expect(result.error.offset).toBeLessThanOrEqual(Math.max(cut, 2));
      }
    }),
    { numRuns: 100 },
  );
});

test("Property 17: a job that is cut off inside the first Band is always malformed-escpos", () => {
  fc.assert(
    fc.property(escposJobArbitrary(2, 40), fc.nat(), ({ device, job }, pick) => {
      const profile = normalizeDevice({ ...device, cutter: "full" });
      const encoded = escposDriver.encode(job, profile);
      if (!encoded.ok) throw new Error("encode failed");
      const bytes = encoded.outputs[0]!;
      const firstBand = 2 + profile.escpos.drawerOff.length;
      const rows = Math.min(job.receipts[0]!.height, Math.min(profile.escpos.bandRows, profile.printer.bandLimit));
      const bandEnd = firstBand + 8 + (profile.printer.printHeadWidth / 8) * rows;
      // Any cut from just inside the first Band's header to one byte before its data ends.
      const cut = firstBand + 1 + (pick % (bandEnd - firstBand - 1));
      const result = escposDriver.decode(bytes.slice(0, cut), profile);
      expect(result).toMatchObject({ ok: false, error: { code: "malformed-escpos" } });
    }),
    { numRuns: 100 },
  );
});

test("Property 17: missing drawer bytes and a missing ESC @ are reported", () => {
  fc.assert(
    fc.property(escposJobArbitrary(2, 20), ({ device, job }) => {
      const expectsDrawer = normalizeDevice({ ...device, escpos: { ...device.escpos, drawerOff: [0x1b, 0x3d, 0x01] }, cutter: "full" });
      const without = normalizeDevice({ ...device, escpos: { ...device.escpos, drawerOff: [] }, cutter: "full" });
      const encoded = escposDriver.encode(job, without);
      if (!encoded.ok) throw new Error("encode failed");
      // The profile expects drawer bytes that the output does not have.
      expect(escposDriver.decode(encoded.outputs[0]!, expectsDrawer)).toMatchObject({ ok: false, error: { code: "malformed-escpos" } });
      // Without ESC @ first.
      expect(escposDriver.decode(encoded.outputs[0]!.slice(1), without)).toMatchObject({ ok: false, error: { code: "malformed-escpos", offset: 0 } });
    }),
    { numRuns: 100 },
  );
});
