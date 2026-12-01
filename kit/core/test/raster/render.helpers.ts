import fc from "fast-check";
import { layout } from "../../src/layout/layout.js";
import type { Page, PrinterProfile } from "../../src/layout/types.js";
import { bodyFont, smallFont } from "../../src/raster/fonts/faces.js";
import type { ReceiptDocument } from "../../src/types.js";
import { targetedDocumentArbitrary } from "../layout/arbitraries.js";
import { anyDocumentArbitrary } from "../layout/layout.helpers.js";
import { greyImage } from "./png.helpers.js";

/** A printer profile that uses one of the two Faces, with whole-number dots per mm and cutter feed. */
export const rasterProfileArbitrary: fc.Arbitrary<PrinterProfile> = fc
  .record({
    paperWidth: fc.constantFrom(384, 512, 576),
    font: fc.constantFrom(bodyFont, smallFont),
    dotsPerMm: fc.constantFrom(8, 12),
    cutterMm: fc.integer({ min: 0, max: 12 }),
    bandLimit: fc.integer({ min: 24, max: 256 }),
    headExtra: fc.integer({ min: 0, max: 64 }),
    contentFraction: fc.option(fc.double({ min: 0, max: 1, noNaN: true }), { nil: undefined }),
    qrModuleDots: fc.option(fc.integer({ min: 1, max: 4 }), { nil: undefined }),
  })
  .map(({ paperWidth, font, dotsPerMm, cutterMm, bandLimit, headExtra, contentFraction, qrModuleDots }) => {
    const profile: PrinterProfile = { paperWidth, dotsPerMm, cutterMm, bandLimit, printHeadWidth: paperWidth + headExtra, font };
    if (contentFraction !== undefined) {
      profile.contentWidth = Math.round(font.cellWidth + contentFraction * (paperWidth - font.cellWidth));
    }
    if (qrModuleDots !== undefined) profile.qrModuleDots = qrModuleDots;
    return profile;
  });

type Loose = Record<string, unknown>;

/**
 * Replaces each image's fake base64 with a small real PNG, keeping the document's shape. The
 * declared size is cut down to 48 dots so a hundred runs stay quick.
 */
function realize(part: unknown, shortQr: boolean): unknown {
  if (typeof part !== "object" || part === null) return part;
  const copy: Loose = { ...(part as Loose) };
  if (copy["name"] === "image" && typeof copy["image"] === "object") {
    const declared = copy["image"] as { width: number; height: number };
    const w = Math.min(48, declared.width);
    const h = Math.min(48, declared.height);
    copy["image"] = greyImage(w, h, (x, y) => ((x * 31 + y * 17) % 7 < 3 ? 20 : 235));
  }
  if (shortQr && copy["name"] === "qrCode" && typeof copy["data"] === "string") copy["data"] = (copy["data"] as string).slice(0, 80) || "x";
  for (const key of ["children", "items", "variants"]) {
    const list = copy[key];
    if (Array.isArray(list)) copy[key] = list.map((child) => realize(child, shortQr));
  }
  return copy;
}

export function realizeImages(document: ReceiptDocument, shortQr = false): ReceiptDocument {
  return { ...document, parts: (document.parts as unknown[]).map((part) => realize(part, shortQr)) } as unknown as ReceiptDocument;
}

/** Whole documents with real images. */
export const rasterDocumentArbitrary: fc.Arbitrary<ReceiptDocument> = anyDocumentArbitrary.map((d) => realizeImages(d));
/** Documents with real images and short QR data, for properties that render each item again. */
export const lightDocumentArbitrary: fc.Arbitrary<ReceiptDocument> = fc
  .oneof(anyDocumentArbitrary, targetedDocumentArbitrary as unknown as fc.Arbitrary<ReceiptDocument>)
  .map((d) => realizeImages(d, true));

export function pageFor(document: ReceiptDocument, profile: PrinterProfile): Page {
  const result = layout(document, profile);
  if (!result.ok) throw new Error(`${result.field}: ${result.message}`);
  return result.page;
}
