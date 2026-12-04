import { createBitmap, type Bitmap } from "../bitmap.js";
import { fail, type Failure, type Result } from "../error.js";
import { fillContours, type Contour } from "./fill.js";
import { OUTLINES } from "./outlines.generated.js";

/**
 * The faces the kit can draw as dots. Each is a licensed open font (the licence files are in
 * `./fonts/`), kept as outlines and filled to one-bit dots at the size asked for.
 *
 * - `blackletter`: name plates. `blackletter-heavy`: the Daily Haunt's name plate.
 * - `headline`: tall narrow capitals for headlines. `headline-sturdy`: the same idea with a heavier
 *   stroke, for figures below about 12 dots tall (see `STURDY_BELOW_DOTS`).
 * - `serif`: old style text. `serif-italic`: the italic lines under headlines.
 *
 * Small capitals are not a face. They are the `smallCaps` option on `serif`.
 */
export type TypeFaceId = keyof typeof OUTLINES;

export const TYPE_FACES = Object.keys(OUTLINES) as readonly TypeFaceId[];

/** Below this cap height in dots, use `headline-sturdy`: the finer strokes of `headline` start to break up. */
export const STURDY_BELOW_DOTS = 12;

export interface TypeOptions {
  /** The em height in dots, a whole number of 1 or more. Cap height is about 0.7 of it. */
  size: number;
  /** Lower case letters are drawn as capitals at `SMALL_CAP_SCALE` of the size. */
  smallCaps?: boolean;
  /** Dots added after every character. Can be negative. Default 0. */
  tracking?: number;
  /** The share of a dot that must be covered for it to print, 0 to 1. Default 0.5. Lower is bolder. */
  coverage?: number;
}

/** Real small capitals are not in these fonts, so they are the capitals shrunk to this share. */
export const SMALL_CAP_SCALE = 0.8;

/**
 * Faces whose own figures are old style, and the face their figures come from. IM Fell's old style "1" is a short
 * stroke with serifs, the same shape as a capital "I", so "A 1 MINUTE READ" read "A I MINUTE READ" and "In 1945" read
 * "In I945". Specs fix-lining-figures (small capitals) and fix-lining-figures-body (all text).
 */
const LINING_FIGURES: Partial<Record<TypeFaceId, TypeFaceId>> = { serif: "headline-sturdy", "serif-italic": "headline-sturdy" };

/** The least cap height, in dots, that any text prints at. Smaller sizes are raised to it (spec real-paper, Requirement 5). */
export const MIN_CAP_DOTS = 9;

/** Below this em height in dots, text uses `SMALL_TYPE_COVERAGE` unless the caller gives one (spec real-paper, Requirement 4.2). */
export const SMALL_TYPE_EM = 24;
/** A little under half a dot, so the hairlines of a thin face print as solid dots instead of dropping out. One threshold, no dither. */
export const SMALL_TYPE_COVERAGE = 0.35;

/** The old style faces, whose hairlines drop out at 0.5 coverage when small. The headline faces keep 0.5: their figures and capitals stay apart. */
const THIN_FACES: readonly TypeFaceId[] = ["serif", "serif-italic"];

/** The size to draw at: `size`, or the smallest whole size above it whose capitals are `MIN_CAP_DOTS` tall. */
export function effectiveSize(face: TypeFaceId, size: number, smallCaps = false): number {
  const share = (OUTLINES[face].capHeight / 1000) * (smallCaps ? SMALL_CAP_SCALE : 1);
  let wanted = size;
  while (wanted * share < MIN_CAP_DOTS - 1e-9) wanted += 1;
  return wanted;
}

const parsed = new Map<string, readonly (readonly number[])[]>();

/** The outline of a character in font units (y up), or undefined when the face has no such glyph. */
function glyphOf(face: TypeFaceId, character: string): { advance: number; contours: readonly (readonly number[])[] } | undefined {
  const entry = (OUTLINES[face].glyphs as Readonly<Record<string, readonly [number, string]>>)[character];
  if (entry === undefined) return undefined;
  const key = `${face}\u0000${character}`;
  let contours = parsed.get(key);
  if (contours === undefined) {
    contours = entry[1] === "" ? [] : entry[1].split("|").map((text) => text.split(" ").map(Number));
    parsed.set(key, contours);
  }
  return { advance: entry[0], contours };
}

/** True when the face has a glyph for every character of `text`. */
export function typeSupports(face: TypeFaceId, text: string): boolean {
  return Array.from(text).every((character) => glyphOf(face, character) !== undefined);
}

interface Placed {
  contours: Contour[];
  width: number;
  top: number;
  bottom: number;
}

/** Lays the text out on a baseline at y = 0, x from 0. Rows grow downward, so a glyph's top is negative. */
function place(face: TypeFaceId, text: string, options: TypeOptions): Result<{ placed: Placed }> {
  const { size: asked, smallCaps = false, tracking = 0 } = options;
  if (!Number.isInteger(asked) || asked < 1) {
    return fail("invalid-scale", `The type size ${String(asked)} is not a whole number of 1 or more.`);
  }
  const size = effectiveSize(face, asked, smallCaps);
  const contours: Contour[] = [];
  let x = 0;
  let top = 0;
  let bottom = 0;
  const lining = LINING_FIGURES[face];
  for (const character of Array.from(text)) {
    const small = smallCaps && character !== character.toUpperCase();
    const figure = lining !== undefined && character >= "0" && character <= "9" ? glyphOf(lining, character) : undefined;
    const glyph = figure ?? glyphOf(face, small ? character.toUpperCase() : character) ?? (small ? glyphOf(face, character) : undefined);
    if (glyph === undefined) {
      return fail("unsupported-glyph", `The character ${JSON.stringify(character)} has no glyph in the ${face} face.`);
    }
    // A lining figure stands as tall as a capital of this face, or as a small capital in small capitals.
    const k =
      figure !== undefined
        ? (size / 1000) * (smallCaps ? SMALL_CAP_SCALE : 1) * (OUTLINES[face].capHeight / OUTLINES[lining!].capHeight)
        : (size / 1000) * (small ? SMALL_CAP_SCALE : 1);
    for (const outline of glyph.contours) {
      const points: number[] = [];
      for (let i = 0; i + 1 < outline.length; i += 2) {
        const px = x + outline[i]! * k;
        const py = -outline[i + 1]! * k;
        points.push(px, py);
        top = Math.min(top, py);
        bottom = Math.max(bottom, py);
      }
      contours.push(points);
    }
    x += glyph.advance * k + tracking;
  }
  return { ok: true, placed: { contours, width: Math.max(0, x - tracking), top, bottom } };
}

/** How wide the text is, in whole dots, and how far its ink reaches above and below the baseline. */
export function measureType(
  face: TypeFaceId,
  text: string,
  options: TypeOptions,
): Result<{ width: number; above: number; below: number }> {
  const result = place(face, text, options);
  if (!result.ok) return result;
  const { placed } = result;
  return { ok: true, width: Math.ceil(placed.width), above: Math.ceil(-placed.top), below: Math.ceil(placed.bottom) };
}

/**
 * Draws the text on `target` with its baseline at `baseline` and its left edge at `x`. Dots outside
 * `target` are ignored. Returns the width drawn.
 */
export function drawType(
  target: Bitmap,
  face: TypeFaceId,
  x: number,
  baseline: number,
  text: string,
  options: TypeOptions,
): { ok: true; width: number } | Failure {
  const result = place(face, text, options);
  if (!result.ok) return result;
  const { placed } = result;
  const moved = placed.contours.map((contour) => contour.map((value, i) => value + (i % 2 === 0 ? x : baseline)));
  const size = effectiveSize(face, options.size, options.smallCaps);
  fillContours(target, moved, options.coverage ?? (size < SMALL_TYPE_EM && THIN_FACES.includes(face) ? SMALL_TYPE_COVERAGE : 0.5));
  return { ok: true, width: Math.ceil(placed.width) };
}

/**
 * The text as a Bitmap just big enough for its ink, with `baseline` the row of the baseline in it.
 * An empty text is a failure, because a Bitmap needs at least one dot.
 */
export function typeBitmap(
  face: TypeFaceId,
  text: string,
  options: TypeOptions,
): Result<{ bitmap: Bitmap; baseline: number }> {
  const measured = measureType(face, text, options);
  if (!measured.ok) return measured;
  const width = Math.max(1, measured.width);
  const height = Math.max(1, measured.above + measured.below);
  const bitmap = createBitmap(width, height);
  const drawn = drawType(bitmap, face, 0, measured.above, text, options);
  if (!drawn.ok) return drawn;
  return { ok: true, bitmap, baseline: measured.above };
}

/**
 * The biggest size from `max` down to `min` at which the text is no wider than `maxWidth`, or
 * undefined when even `min` is too wide. Use it to shrink a name plate until it fits or passes the ink limit.
 */
export function fitTypeSize(
  face: TypeFaceId,
  text: string,
  maxWidth: number,
  range: { max: number; min?: number },
  options: Omit<TypeOptions, "size"> = {},
): number | undefined {
  for (let size = Math.floor(range.max); size >= Math.max(1, range.min ?? 1); size--) {
    const measured = measureType(face, text, { ...options, size });
    if (measured.ok && measured.width <= maxWidth) return size;
  }
  return undefined;
}
