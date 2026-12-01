import { validateProfile } from "../layout/profile.js";
import type { NormalizedProfile, Page, PlacedItem, PrinterProfile } from "../layout/types.js";
import { blit, createBitmap, fillRect, type Bitmap } from "./bitmap.js";
import { tearLineBitmap } from "./escpos-encode.js";
import { fail, type Failure, type Result } from "./error.js";
import { faceFor } from "./fonts/faces.js";
import { drawImageItem, type ImageCache } from "./image.js";
import { drawQrItem } from "./qr.js";
import { drawText, PLAIN } from "./text.js";

/** Height of the Bitmap for a Page, in dots (raster-encoding, Requirement 3.2). */
export function pageHeightDots(page: Page, profile: NormalizedProfile): number {
  return Math.round(page.totalLengthMm * profile.dotsPerMm);
}

const isWhole = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value);

/** Puts the item index in front of an error from a drawing step. */
function atItem(index: number, failure: Failure): Failure {
  return { ok: false, error: { ...failure.error, message: `Item ${index}: ${failure.error.message}` } };
}

/**
 * Draws a Page into a Bitmap `printHeadWidth` dots wide. This is the one place a Page
 * becomes dots: the preview, the PNG and the printer all call it. It uses no DOM and
 * never throws. It does not crop: an item outside the Bitmap is an error.
 */
export function render(page: Page, profile: PrinterProfile): Result<{ bitmap: Bitmap }> {
  const checked = validateProfile(profile);
  if (!checked.ok) {
    return fail("invalid-profile", `The printer profile is not valid: ${checked.message}`, { field: checked.field });
  }
  const normal = checked.profile;
  const face = faceFor(normal.font);
  if (face === undefined) {
    return fail(
      "unknown-font",
      `The font cell of ${normal.font.cellWidth} by ${normal.font.lineHeight} dots is neither the body face (12 by 24) nor the small face (9 by 17).`,
    );
  }

  const width = normal.printHeadWidth;
  const height = pageHeightDots(page, normal);
  if (!isWhole(width) || width < 1 || !isWhole(height) || height < 1) {
    return fail(
      "invalid-bitmap",
      `The Page would be ${width} by ${height} dots. A Bitmap needs at least one row, so a Page with no length cannot be drawn.`,
    );
  }
  const bitmap = createBitmap(width, height);
  const images: ImageCache = new Map();

  for (let index = 0; index < page.placedItems.length; index++) {
    const item: PlacedItem = page.placedItems[index]!;
    const { x, y } = item;
    if (
      ![x, y, item.width, item.height].every(isWhole) ||
      x < 0 ||
      y < 0 ||
      item.width < 0 ||
      item.height < 0 ||
      x + item.width > width ||
      y + item.height > height
    ) {
      return fail(
        "item-out-of-bounds",
        `Item ${index} (${item.kind}) at ${x},${y}, ${item.width} by ${item.height} dots, does not fit the ${width} by ${height} dot page.`,
      );
    }

    let result: { ok: true } | Failure = { ok: true };
    switch (item.kind) {
      case "text": {
        const text = item.text ?? "";
        const scale = item.scale ?? 1;
        const needed = Array.from(text).length * face.font.cellWidth * scale;
        if (needed > item.width) {
          return fail("item-out-of-bounds", `Item ${index} (text) is ${needed} dots wide, but its box is ${item.width}.`);
        }
        result = drawText(bitmap, face, x, y, text, { ...PLAIN, bold: item.bold === true, scale });
        break;
      }
      case "bar":
      case "rule":
        fillRect(bitmap, x, y, item.width, item.height, true);
        break;
      case "image":
        result = drawImageItem(bitmap, item, images);
        break;
      case "qr":
        result = drawQrItem(bitmap, item);
        break;
      case "cut":
        // A tear draws the Tear_Line. A full or partial cut is blank paper; its command is the encoder's.
        if (item.cutStyle === "tear") blit(bitmap, tearLineBitmap(item.width), x, y);
        break;
    }
    if (!result.ok) return atItem(index, result);
  }
  return { ok: true, bitmap };
}
