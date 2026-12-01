import jsQR from "jsqr";
import { qrVersionFor } from "../../src/layout/qr.js";
import type { PlacedItem } from "../../src/layout/types.js";
import { getDot, type Bitmap } from "../../src/raster/bitmap.js";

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

/** Reads a QR code from a Bitmap. Returns undefined when no code is found. */
export function readQr(bitmap: Bitmap): string | undefined {
  return jsQR(toRgba(bitmap), bitmap.width, bitmap.height)?.data;
}

/** One whole `qr` item for `data`, sized the way the Layout does: smallest version at level L. */
export function qrItem(data: string, moduleDots: number, extra: Partial<PlacedItem> = {}): PlacedItem {
  const version = qrVersionFor(new TextEncoder().encode(data).length);
  if (version === undefined) throw new Error("The data does not fit any QR version.");
  const modules = 17 + 4 * version;
  const side = (modules + 8) * moduleDots;
  return { kind: "qr", x: 0, y: 0, width: side, height: side, data, modules, moduleDots, offsetY: 0, ...extra };
}
