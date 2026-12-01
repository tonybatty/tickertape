import { blit, createBitmap, fillRect, invertRect, setDot, type Bitmap } from "./bitmap.js";
import { fail, type Failure } from "./error.js";
import { glyphDot, type Face } from "./fonts/faces.js";

export interface TextStyle {
  bold: boolean;
  slant: boolean;
  underline: boolean;
  inverse: boolean;
  /** A whole number of 1 or more. */
  scale: number;
}

export const PLAIN: TextStyle = { bold: false, slant: false, underline: false, inverse: false, scale: 1 };

/** Rows of a glyph cell after the bold rule (Requirement 4.1), as a list of ink dots. */
export function glyphInk(face: Face, glyph: Uint8Array, bold: boolean): [number, number][] {
  const { cellWidth, lineHeight } = face.font;
  const ink: [number, number][] = [];
  for (let y = 0; y < lineHeight; y++) {
    for (let x = 0; x < cellWidth; x++) {
      if (glyphDot(face, glyph, x, y) === 0) continue;
      ink.push([x, y]);
      // One dot to the right, only when that dot and the next are both paper, and it stays in the cell.
      if (bold && x + 1 < cellWidth && glyphDot(face, glyph, x + 1, y) === 0 && glyphDot(face, glyph, x + 2, y) === 0) {
        ink.push([x + 1, y]);
      }
    }
  }
  return ink;
}

/** How far a scaled glyph row moves to the right when slanted (Requirement 4.3). */
export function slantShift(row: number, scaledHeight: number): number {
  return Math.round(((scaledHeight - 1) / 2 - row) / 4);
}

/** Rows of an underline for a scaled cell height (Requirement 4.4). */
export function underlineThickness(scaledHeight: number): number {
  return Math.max(1, Math.round(scaledHeight / 12));
}

/**
 * Draws one run of text with its top left at (x, y). The order of styles is bold, scale,
 * slant, underline, inverse. Ink that slant pushes outside the run is kept, and ink
 * outside `target` is clipped. Nothing is drawn when the scale or a character is bad.
 */
export function drawText(
  target: Bitmap,
  face: Face,
  x: number,
  y: number,
  text: string,
  style: TextStyle,
): { ok: true; width: number; height: number } | Failure {
  const { scale } = style;
  if (!Number.isInteger(scale) || scale < 1) {
    return fail("invalid-scale", `The text scale ${String(scale)} is not a whole number of 1 or more.`);
  }
  const characters = Array.from(text);
  const glyphs: Uint8Array[] = [];
  for (const character of characters) {
    const glyph = face.glyphs.get(character);
    if (glyph === undefined) {
      return fail("unsupported-glyph", `The character ${JSON.stringify(character)} has no glyph in the ${face.font.cellWidth} by ${face.font.lineHeight} face.`);
    }
    glyphs.push(glyph);
  }

  const { cellWidth, lineHeight } = face.font;
  const cellW = cellWidth * scale;
  const cellH = lineHeight * scale;
  const runWidth = cellW * characters.length;
  if (runWidth === 0) return { ok: true, width: 0, height: cellH };

  // Drawn in a scratch Bitmap with a margin, so slanted ink can leave the run and inverse can stay inside it.
  const margin = style.slant ? Math.ceil(cellH / 8) + 1 : 0;
  const scratch = createBitmap(runWidth + margin * 2, cellH);

  glyphs.forEach((glyph, index) => {
    for (const [gx, gy] of glyphInk(face, glyph, style.bold)) {
      for (let dy = 0; dy < scale; dy++) {
        const row = gy * scale + dy;
        const shift = style.slant ? slantShift(row, cellH) : 0;
        for (let dx = 0; dx < scale; dx++) {
          setDot(scratch, margin + index * cellW + gx * scale + dx + shift, row, true);
        }
      }
    }
  });

  if (style.underline) {
    const thickness = underlineThickness(cellH);
    fillRect(scratch, margin, cellH - thickness, runWidth, thickness, true);
  }
  if (style.inverse) invertRect(scratch, margin, 0, runWidth, cellH);

  blit(target, scratch, x - margin, y);
  return { ok: true, width: runWidth, height: cellH };
}
