import { createBitmap, type Bitmap } from "../raster/bitmap.js";
import { fail, type Result } from "../raster/error.js";
import { drawType, measureType, type TypeFaceId, type TypeOptions } from "../raster/type/typeface.js";
import { fillContours, type Contour } from "../raster/type/fill.js";
import { canvas, engraveMask, hatchOf, outlineOf, overlay, type Box, type Hatch } from "./canvas.js";
import { inkReport } from "./ink.js";

// Big letters and shapes as an outline filled with lines, never solid black, so a heavy face still prints light.

/** Lines inside a letter or shape. Default: slanting lines 3 dots apart. */
const DEFAULT_FILL: Hatch = { pitch: 3, direction: "rising" };

/** A shape from polygons on a Box: its outline, and lines across its inside. */
export function engraveShape(box: Box, contours: readonly Contour[], fill: Hatch = DEFAULT_FILL): Bitmap {
  const mask = canvas(box);
  fillContours(mask, contours, 0.5);
  const out = canvas(box);
  overlay(out, outlineOf(mask));
  overlay(out, hatchOf(mask, fill));
  return out;
}

export interface LetteringOptions extends Omit<TypeOptions, "coverage"> {
  /** Lines inside the letters. Default: slanting, 3 dots apart. */
  fill?: Hatch;
}

/**
 * Text as outlined letters filled with lines. The Bitmap has one dot of paper round the ink so the
 * outline is whole. `baseline` is the row of the baseline in it. Works for every face; use it for
 * the large letters of a name plate, a headline or a first letter.
 */
export function engraveLettering(
  face: TypeFaceId,
  text: string,
  options: LetteringOptions,
): Result<{ bitmap: Bitmap; baseline: number }> {
  const { fill = DEFAULT_FILL, ...typeOptions } = options;
  const measured = measureType(face, text, typeOptions);
  if (!measured.ok) return measured;
  const width = Math.max(1, measured.width) + 2;
  const height = Math.max(1, measured.above + measured.below) + 2;
  const mask = createBitmap(width, height);
  const drawn = drawType(mask, face, 1, measured.above + 1, text, typeOptions);
  if (!drawn.ok) return drawn;
  const bitmap = canvas({ width, height });
  engraveMask(bitmap, mask, fill);
  return { ok: true, bitmap, baseline: measured.above + 1 };
}

/**
 * The biggest size from `max` down to `min` at which the engraved text is no wider than `maxWidth`
 * and passes the ink limit, with the Bitmap drawn at that size. Used to shrink a name plate until it fits.
 */
export function fitLettering(
  face: TypeFaceId,
  text: string,
  maxWidth: number,
  range: { max: number; min?: number },
  options: Omit<LetteringOptions, "size"> = {},
): Result<{ bitmap: Bitmap; baseline: number; size: number }> {
  for (let size = Math.floor(range.max); size >= Math.max(1, range.min ?? 1); size--) {
    const measured = measureType(face, text, { ...options, size });
    if (!measured.ok) return measured;
    if (measured.width + 2 > maxWidth) continue;
    const made = engraveLettering(face, text, { ...options, size });
    if (!made.ok) return made;
    if (inkReport(made.bitmap).withinLimit) return { ...made, size };
  }
  return fail("item-out-of-bounds", `The text does not fit ${maxWidth} dots within the ink limit at any size from ${range.max} down to ${range.min ?? 1}.`);
}
