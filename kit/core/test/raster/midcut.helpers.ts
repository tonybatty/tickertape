import fc from "fast-check";
import type { Bitmap } from "../../src/raster/bitmap.js";
import type { Job } from "../../src/raster/driver.js";
import { bodyFont } from "../../src/raster/fonts/faces.js";
import { validateDeviceProfile, type CutterMode, type NormalizedDeviceProfile } from "../../src/raster/profile.js";
import type { ReceiptDocument } from "../../src/types.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { bitmapArbitrary } from "./escpos.helpers.js";

/** An ESC/POS device profile at 384 dots with a cutter, a band limit and a partialCut flag. */
export function device(cutter: CutterMode, partialCut: boolean | undefined, bandRows = 255): NormalizedDeviceProfile {
  const printer = { paperWidth: 384, dotsPerMm: 8, cutterMm: 5, bandLimit: 255, printHeadWidth: 384, font: bodyFont };
  const result = validateDeviceProfile({
    name: "midcut-test",
    driver: "escpos-raster",
    cutter,
    printer: partialCut === undefined ? printer : { ...printer, partialCut },
    escpos: { bandRows },
  });
  if (!result.ok) throw new Error(result.error.message);
  return result.profile;
}

/** Ascending cut rows from 1 to the height, some equal to the height. */
export const rowsFor = (bitmap: Bitmap): fc.Arbitrary<number[]> =>
  fc
    .uniqueArray(fc.integer({ min: 1, max: bitmap.height }), { maxLength: 4 })
    .map((rows) => [...rows].sort((a, b) => a - b));

/** A Job of 1 to 3 receipts of 384 dots, each with random cut rows. */
export const cutJobArbitrary: fc.Arbitrary<Job & { cuts: number[][] }> = fc
  .array(bitmapArbitrary(384, 80), { minLength: 1, maxLength: 3 })
  .chain((receipts) => fc.tuple(...receipts.map(rowsFor)).map((cuts) => ({ receipts, cuts })));

type Style = "full" | "partial" | "tear";
const text = { name: "textLine", text: [{ text: "Post the parcel", bold: false }] };

/** Documents of text lines and cuts of the given styles, always starting with text. */
export const styledDocumentArbitrary = (styles: readonly Style[]): fc.Arbitrary<ReceiptDocument> =>
  fc
    .array(fc.oneof(fc.constant(text as unknown), fc.constantFrom(...styles).map((style) => ({ name: "cut", style }))), {
      minLength: 1,
      maxLength: 8,
    })
    .map((parts) => ({ version: CURRENT_VERSION, parts: [text, ...parts] }) as unknown as ReceiptDocument);
