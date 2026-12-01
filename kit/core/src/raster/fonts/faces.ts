import type { Font } from "../../layout/types.js";
import { CELL_HEIGHT as BODY_HEIGHT, CELL_WIDTH as BODY_WIDTH, GLYPHS as BODY_GLYPHS } from "./glyphs-body.js";
import { CELL_HEIGHT as SMALL_HEIGHT, CELL_WIDTH as SMALL_WIDTH, GLYPHS as SMALL_GLYPHS } from "./glyphs-small.js";

/**
 * A bitmap font ready to draw. `glyphs` maps a character to its cell as packed rows
 * (most significant bit first, `ceil(cellWidth / 8)` bytes per row, ink is 1).
 */
export interface Face {
  font: Font;
  glyphs: ReadonlyMap<string, Uint8Array>;
}

/** Characters both Faces must have (raster-encoding, Requirement 2.6). */
export const REQUIRED_CHARACTERS: readonly string[] = [
  ...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)),
  ..."£€°éèü\u2018\u2019\u201C\u201D\u2026\u2022\u2610\u2611\u2612\u2713\u2717",
];

function unhex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

function makeFace(table: Readonly<Record<string, string>>, cellWidth: number, lineHeight: number): Face {
  const glyphs = new Map<string, Uint8Array>();
  for (const [codePoint, hex] of Object.entries(table)) glyphs.set(String.fromCodePoint(parseInt(codePoint, 16)), unhex(hex));
  return { font: { characters: new Set(glyphs.keys()), cellWidth, lineHeight }, glyphs };
}

/** Spleen 12x24 in a 12 by 24 cell. */
export const bodyFace: Face = makeFace(BODY_GLYPHS, BODY_WIDTH, BODY_HEIGHT);
/** Spleen 8x16 glyphs at the top left of a 9 by 17 cell (the ESC/POS Font B cell). */
export const smallFace: Face = makeFace(SMALL_GLYPHS, SMALL_WIDTH, SMALL_HEIGHT);

export const bodyFont: Font = bodyFace.font;
export const smallFont: Font = smallFace.font;

/** The Face whose cell matches the font, or undefined when neither does. */
export function faceFor(font: Font): Face | undefined {
  for (const face of [bodyFace, smallFace]) {
    if (face.font.cellWidth === font.cellWidth && face.font.lineHeight === font.lineHeight) return face;
  }
  return undefined;
}

/** One dot of a glyph: 1 for ink. Outside the cell reads as paper. */
export function glyphDot(face: Face, glyph: Uint8Array, x: number, y: number): 0 | 1 {
  const { cellWidth, lineHeight } = face.font;
  if (x < 0 || y < 0 || x >= cellWidth || y >= lineHeight) return 0;
  const stride = Math.ceil(cellWidth / 8);
  return ((glyph[y * stride + (x >> 3)]! >> (7 - (x & 7))) & 1) as 0 | 1;
}
