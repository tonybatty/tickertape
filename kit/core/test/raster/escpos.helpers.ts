import fc from "fast-check";
import type { Bitmap } from "../../src/raster/bitmap.js";
import type { Job } from "../../src/raster/driver.js";
import { bodyFont, smallFont } from "../../src/raster/fonts/faces.js";
import { validateDeviceProfile, type DeviceProfile, type NormalizedDeviceProfile } from "../../src/raster/profile.js";

export interface EscposCase {
  profile: NormalizedDeviceProfile;
}

/** An ESC/POS device profile whose head width is a multiple of 8, with random band limits. */
export const escposProfileArbitrary: fc.Arbitrary<DeviceProfile> = fc
  .record({
    paperWidth: fc.constantFrom(384, 512, 576),
    headExtra: fc.integer({ min: 0, max: 8 }),
    font: fc.constantFrom(bodyFont, smallFont),
    dotsPerMm: fc.constantFrom(8, 12),
    cutterMm: fc.integer({ min: 0, max: 8 }),
    bandLimit: fc.integer({ min: 1, max: 600 }),
    cutter: fc.constantFrom("full" as const, "partial" as const, "none" as const),
    bandRows: fc.option(fc.integer({ min: 1, max: 600 }), { nil: undefined }),
    // At least 1 mm, so a Job of several receipts without a cutter has a feed to tell them apart.
    tearFeedMm: fc.option(fc.integer({ min: 1, max: 40 }), { nil: undefined }),
    drawerOff: fc.option(fc.array(fc.integer({ min: 0, max: 255 }), { minLength: 1, maxLength: 5 }), { nil: undefined }),
  })
  .map(({ paperWidth, headExtra, font, dotsPerMm, cutterMm, bandLimit, cutter, bandRows, tearFeedMm, drawerOff }) => {
    const profile: DeviceProfile = {
      name: "escpos-test",
      driver: "escpos-raster",
      cutter,
      printer: { paperWidth, dotsPerMm, cutterMm, bandLimit, printHeadWidth: paperWidth + headExtra * 8, font },
    };
    const escpos: NonNullable<DeviceProfile["escpos"]> = {};
    if (bandRows !== undefined) escpos.bandRows = bandRows;
    if (tearFeedMm !== undefined) escpos.tearFeedMm = tearFeedMm;
    if (drawerOff !== undefined) escpos.drawerOff = drawerOff;
    if (Object.keys(escpos).length > 0) profile.escpos = escpos;
    return profile;
  });

export function normalizeDevice(profile: DeviceProfile): NormalizedDeviceProfile {
  const result = validateDeviceProfile(profile);
  if (!result.ok) throw new Error(result.error.message);
  return result.profile;
}

/** A Bitmap `width` dots wide with random dots and 1 to `maxRows` rows. Width must be a multiple of 8 for no padding bits. */
export const bitmapArbitrary = (width: number, maxRows = 300, minRows = 1): fc.Arbitrary<Bitmap> =>
  fc.integer({ min: minRows, max: maxRows }).chain((height) =>
    fc.uint8Array({ minLength: height * Math.ceil(width / 8), maxLength: height * Math.ceil(width / 8) }).map((data) => {
      const stride = Math.ceil(width / 8);
      const spare = stride * 8 - width;
      if (spare > 0) for (let y = 0; y < height; y++) data[y * stride + stride - 1]! &= 0xff << spare;
      return { width, height, data };
    }),
  );

/** A profile and a Job of 1 to `maxReceipts` Bitmaps that match its head width. */
export const escposJobArbitrary = (maxReceipts = 5, maxRows = 120): fc.Arbitrary<{ device: DeviceProfile; job: Job }> =>
  escposProfileArbitrary.chain((device) =>
    fc
      .array(bitmapArbitrary(device.printer.printHeadWidth, maxRows), { minLength: 1, maxLength: maxReceipts })
      .map((receipts) => ({ device, job: { receipts } })),
  );
