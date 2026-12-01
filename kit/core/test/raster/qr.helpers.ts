import jsQR from "jsqr";
import { qrVersionFor } from "../../src/layout/qr.js";
import type { PlacedItem } from "../../src/layout/types.js";
import { createBitmap, getDot, setDot, type Bitmap } from "../../src/raster/bitmap.js";

/** What jsqr reads: RGBA pixels, ink as black. */
export function toRgba(bitmap: Bitmap): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(bitmap.width * bitmap.height * 4);
  for (let y = 0; y < bitmap.height; y++) {
    for (let x = 0; x < bitmap.width; x++) {
      const value = getDot(bitmap, x, y) === 1 ? 0 : 255;
      const at = (y * bitmap.width + x) * 4;
      rgba[at] = rgba[at + 1] = rgba[at + 2] = value;
      rgba[at + 3] = 255;
    }
  }
  return rgba;
}

/** Repeats every dot `factor` by `factor` times. */
export function enlarge(bitmap: Bitmap, factor: number): Bitmap {
  const big = createBitmap(bitmap.width * factor, bitmap.height * factor);
  for (let y = 0; y < big.height; y++) {
    for (let x = 0; x < big.width; x++) {
      if (getDot(bitmap, Math.floor(x / factor), Math.floor(y / factor)) === 1) setDot(big, x, y, true);
    }
  }
  return big;
}

/**
 * Reads a QR code from a Bitmap. Returns undefined when no code is found. jsqr cannot find a
 * small code drawn at 1 dot per module, so a Bitmap is enlarged by a whole number first. That
 * repeats the same dots, so the code that is read is the code that was drawn.
 */
export function readQr(bitmap: Bitmap, enlargeBy = 1): string | undefined {
  const read = enlargeBy === 1 ? bitmap : enlarge(bitmap, enlargeBy);
  return jsQR(toRgba(read), read.width, read.height)?.data;
}

/** One whole `qr` item for `data`, sized the way the Layout does: smallest version at level L. */
export function qrItem(data: string, moduleDots: number, extra: Partial<PlacedItem> = {}): PlacedItem {
  const version = qrVersionFor(new TextEncoder().encode(data).length);
  if (version === undefined) throw new Error("The data does not fit any QR version.");
  const modules = 17 + 4 * version;
  const side = (modules + 8) * moduleDots;
  return { kind: "qr", x: 0, y: 0, width: side, height: side, data, modules, moduleDots, offsetY: 0, ...extra };
}
