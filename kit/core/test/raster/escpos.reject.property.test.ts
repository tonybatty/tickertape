import fc from "fast-check";
import { expect, test } from "vitest";
import { createBitmap } from "../../src/raster/bitmap.js";
import { encodeEscpos } from "../../src/raster/escpos-encode.js";
import { bitmapArbitrary, escposJobArbitrary, normalizeDevice } from "./escpos.helpers.js";
import { validateDeviceProfile, type DeviceProfile } from "../../src/raster/profile.js";

// Feature: raster-encoding, Property 16: What cannot print faithfully is refused
test("Property 16: an empty Job is empty-job", () => {
  fc.assert(
    fc.property(escposJobArbitrary(1, 5), ({ device }) => {
      const result = encodeEscpos({ receipts: [] }, normalizeDevice(device));
      expect(result).toMatchObject({ ok: false, error: { code: "empty-job" } });
      expect(result).not.toHaveProperty("outputs");
    }),
    { numRuns: 100 },
  );
});

test("Property 16: a Receipt of the wrong width is width-mismatch with its index, and no bytes", () => {
  fc.assert(
    fc.property(
      escposJobArbitrary(4, 20),
      fc.integer({ min: 1, max: 700 }),
      fc.nat(),
      ({ device, job }, wrongWidth, pick) => {
        fc.pre(wrongWidth !== device.printer.printHeadWidth);
        const profile = normalizeDevice(device);
        const index = pick % job.receipts.length;
        const receipts = job.receipts.map((r, i) => (i === index ? createBitmap(wrongWidth, 3) : r));
        const result = encodeEscpos({ receipts }, profile);
        expect(result).toMatchObject({ ok: false, error: { code: "width-mismatch", receiptIndex: index } });
        expect(result).not.toHaveProperty("outputs");
        if (!result.ok) {
          expect(result.error.message).toContain(String(wrongWidth));
          expect(result.error.message).toContain(String(profile.printer.printHeadWidth));
        }
      },
    ),
    { numRuns: 100 },
  );
});

test("Property 16: an invalid Bitmap is invalid-bitmap with its index, and a bad last Receipt means no bytes for the good ones", () => {
  fc.assert(
    fc.property(escposJobArbitrary(4, 20), ({ device, job }) => {
      const profile = normalizeDevice(device);
      const bad = { ...job.receipts[0]!, data: new Uint8Array(1) };
      const receipts = [...job.receipts, bad];
      const result = encodeEscpos({ receipts }, profile);
      expect(result).toMatchObject({ ok: false, error: { code: "invalid-bitmap", receiptIndex: receipts.length - 1 } });
      expect(result).not.toHaveProperty("outputs");
    }),
    { numRuns: 100 },
  );
});

test("Property 16: a head width that is not a multiple of 8 is width-not-byte-aligned", () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 7 }), fc.constantFrom(384, 512, 576), (extra, paperWidth) => {
      const device: DeviceProfile = {
        name: "odd",
        driver: "escpos-raster",
        cutter: "full",
        printer: { ...normalizeDeviceFor(paperWidth), printHeadWidth: paperWidth + extra },
      };
      const checked = validateDeviceProfile(device);
      expect(checked.ok).toBe(true);
      if (!checked.ok) return;
      const result = encodeEscpos({ receipts: [createBitmap(paperWidth + extra, 2)] }, checked.profile);
      expect(result).toMatchObject({ ok: false, error: { code: "width-not-byte-aligned" } });
      expect(result).not.toHaveProperty("outputs");
    }),
    { numRuns: 100 },
  );
});

test("Property 16: the same bad input gives the same error every time, and a good encode keeps the Bitmap size", () => {
  fc.assert(
    fc.property(escposJobArbitrary(3, 30), bitmapArbitrary(16, 4), ({ device, job }, odd) => {
      const profile = normalizeDevice(device);
      const bad = { receipts: [...job.receipts, odd] };
      expect(encodeEscpos(bad, profile)).toEqual(encodeEscpos(bad, profile));
      const before = job.receipts.map((r) => [r.width, r.height, Uint8Array.from(r.data)] as const);
      expect(encodeEscpos(job, profile).ok).toBe(true);
      expect(job.receipts.map((r) => [r.width, r.height, r.data] as const)).toEqual(before);
    }),
    { numRuns: 100 },
  );
});

function normalizeDeviceFor(paperWidth: number): DeviceProfile["printer"] {
  return { paperWidth, dotsPerMm: 8, cutterMm: 5, bandLimit: 255, printHeadWidth: paperWidth, font: { characters: new Set(["a"]), cellWidth: 12, lineHeight: 24 } };
}
