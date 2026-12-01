import fc from "fast-check";
import { expect, test } from "vitest";
import { diffBitmaps } from "../../src/raster/bitmap.js";
import { pngDriver } from "../../src/raster/png.js";
import { PROFILE_58MM, validateDeviceProfile, type DeviceProfile } from "../../src/raster/profile.js";
import { bitmapArbitrary } from "./escpos.helpers.js";

const profileOf = (extra: Partial<DeviceProfile> = {}) => {
  const checked = validateDeviceProfile({ ...PROFILE_58MM, ...extra });
  if (!checked.ok) throw new Error(checked.error.message);
  return checked.profile;
};

const anyBitmap = fc
  .integer({ min: 1, max: 600 })
  .chain((width) => bitmapArbitrary(width, 60));

// Feature: raster-encoding, Property 12: PNG encode then decode returns the original
test("Property 12: decode returns the original Bitmap and encoding twice gives the same bytes", () => {
  fc.assert(
    fc.property(anyBitmap, (bitmap) => {
      const job = { receipts: [bitmap] };
      const a = pngDriver.encode(job, profileOf());
      const b = pngDriver.encode(job, profileOf());
      expect(a.ok && b.ok).toBe(true);
      if (!a.ok || !b.ok) return;
      expect(a.outputs[0]).toEqual(b.outputs[0]);
      const decoded = pngDriver.decode(a.outputs[0]!, profileOf());
      expect(decoded.ok).toBe(true);
      if (!decoded.ok) return;
      expect(decoded.receipts.length).toBe(1);
      expect(diffBitmaps(bitmap, decoded.receipts[0]!.bitmap).equal).toBe(true);
      expect(decoded.receipts[0]!.ended).toBe("end");
    }),
    { numRuns: 100 },
  );
});

test("Property 12: a Job of N receipts gives N outputs in order", () => {
  fc.assert(
    fc.property(fc.array(anyBitmap, { minLength: 1, maxLength: 5 }), (receipts) => {
      const result = pngDriver.encode({ receipts }, profileOf());
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.outputs.length).toBe(receipts.length);
      result.outputs.forEach((output, i) => {
        const decoded = pngDriver.decode(output, profileOf());
        expect(decoded.ok && diffBitmaps(receipts[i]!, decoded.receipts[0]!.bitmap).equal).toBe(true);
      });
    }),
    { numRuns: 100 },
  );
});

test("Property 12: the cutter and escpos settings change nothing", () => {
  fc.assert(
    fc.property(anyBitmap, fc.constantFrom("full" as const, "partial" as const, "none" as const), fc.integer({ min: 1, max: 600 }), (bitmap, cutter, bandRows) => {
      const plain = pngDriver.encode({ receipts: [bitmap] }, profileOf());
      const other = pngDriver.encode({ receipts: [bitmap] }, profileOf({ cutter, escpos: { bandRows, tearFeedMm: 3, drawerOff: [1, 2] } }));
      expect(other).toEqual(plain);
    }),
    { numRuns: 100 },
  );
});

// Feature: raster-encoding, Property 17: Decoders reject bad bytes and never throw (PNG part)
test("Property 17: random bytes give malformed-png and never throw", () => {
  fc.assert(
    fc.property(fc.uint8Array({ maxLength: 200 }), (bytes) => {
      const result = pngDriver.decode(bytes, profileOf());
      expect(result).toMatchObject({ ok: false, error: { code: "malformed-png" } });
    }),
    { numRuns: 100 },
  );
});

test("Property 17: a PNG cut off at any length never throws, and never decodes to a different picture", () => {
  fc.assert(
    fc.property(anyBitmap, fc.double({ min: 0, max: 1, noNaN: true }), (bitmap, fraction) => {
      const encoded = pngDriver.encode({ receipts: [bitmap] }, profileOf());
      if (!encoded.ok) throw new Error("encode failed");
      const bytes = encoded.outputs[0]!;
      const result = pngDriver.decode(bytes.slice(0, Math.floor(fraction * (bytes.length - 1))), profileOf());
      // Losing only the closing chunk still leaves every dot, so a success must be the original picture.
      if (result.ok) expect(diffBitmaps(bitmap, result.receipts[0]!.bitmap).equal).toBe(true);
      else expect(result.error.code).toBe("malformed-png");
    }),
    { numRuns: 100 },
  );
});

test("an empty job and a bad Bitmap are refused with no bytes", () => {
  expect(pngDriver.encode({ receipts: [] }, profileOf())).toMatchObject({ ok: false, error: { code: "empty-job" } });
  const bad = { width: 8, height: 2, data: new Uint8Array(1) };
  expect(pngDriver.encode({ receipts: [bad] }, profileOf())).toMatchObject({ ok: false, error: { code: "invalid-bitmap", receiptIndex: 0 } });
});
