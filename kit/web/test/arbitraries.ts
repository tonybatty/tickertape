import { createBitmap, setDot, validateDeviceProfile, type Bitmap, type DeviceProfile, type NormalizedDeviceProfile } from "@tickertape/core";
import fc from "fast-check";

// Shared generators for the browser-printing tests.

export const WIDTHS = [384, 512, 576] as const;

/** A random Bitmap `width` dots wide with `rows` rows, filled from a list of ink positions. */
export function bitmapFrom(width: number, rows: number, ink: readonly number[]): Bitmap {
  const bitmap = createBitmap(width, rows);
  for (const n of ink) setDot(bitmap, n % width, Math.floor(n / width) % rows, true);
  return bitmap;
}

/** Bitmaps of width 384, 512 or 576 and 1 to 300 rows (Requirement 5). */
export const arbBitmap: fc.Arbitrary<Bitmap> = fc
  .tuple(fc.constantFrom(...WIDTHS), fc.integer({ min: 1, max: 300 }), fc.array(fc.nat(576 * 300), { maxLength: 400 }))
  .map(([width, rows, ink]) => bitmapFrom(width, rows, ink));

/** Bitmaps of one given width and 1 to `maxRows` rows. */
export const arbBitmapOfWidth = (width: number, maxRows = 300): fc.Arbitrary<Bitmap> =>
  fc.tuple(fc.integer({ min: 1, max: maxRows }), fc.array(fc.nat(width * maxRows), { maxLength: 400 })).map(([rows, ink]) => bitmapFrom(width, rows, ink));

export const arbBandRows = fc.integer({ min: 1, max: 255 });

/** 0 to 3 drawer bytes. */
export const arbDrawerOff = fc.array(fc.integer({ min: 0, max: 255 }), { maxLength: 3 });

/** A normalized ESC/POS profile for a print width, with the given Band limit, drawer bytes and cutter. */
export function escposProfile(
  base: DeviceProfile,
  width: number,
  bandRows: number,
  drawerOff: readonly number[],
  cutter: "full" | "partial" | "none" = "full",
): NormalizedDeviceProfile {
  const checked = validateDeviceProfile({
    name: base.name,
    printer: { ...base.printer, paperWidth: width, printHeadWidth: width },
    driver: "escpos-raster",
    cutter,
    escpos: { bandRows, drawerOff },
  });
  if (!checked.ok) throw new Error(checked.error.message);
  return checked.profile;
}
