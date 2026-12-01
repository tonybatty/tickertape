import fc from "fast-check";
import { expect, test } from "vitest";
import { bodyFace, glyphDot, smallFace, type Face } from "../../src/raster/fonts/faces.js";
import { glyphInk } from "../../src/raster/text.js";

const faces: readonly Face[] = [bodyFace, smallFace];

function rows(face: Face, ink: readonly [number, number][]): number[][] {
  const { cellWidth, lineHeight } = face.font;
  const grid = Array.from({ length: lineHeight }, () => new Array<number>(cellWidth).fill(0));
  for (const [x, y] of ink) grid[y]![x] = 1;
  return grid;
}

const runCount = (row: readonly number[]): number => row.filter((dot, i) => dot === 1 && row[i - 1] !== 1).length;
const inkCount = (grid: number[][]): number => grid.reduce((sum, row) => sum + row.reduce((a, b) => a + b, 0), 0);

function plainGrid(face: Face, glyph: Uint8Array): number[][] {
  const { cellWidth, lineHeight } = face.font;
  return Array.from({ length: lineHeight }, (_, y) => Array.from({ length: cellWidth }, (_, x) => glyphDot(face, glyph, x, y)));
}

// Feature: raster-encoding, Property 5: Bold thickens and never joins strokes
test("Property 5: bold M, m, W and w add ink, at most double it, in both faces", () => {
  for (const face of faces) {
    for (const character of ["M", "m", "W", "w"]) {
      const glyph = face.glyphs.get(character)!;
      const regular = plainGrid(face, glyph);
      const bold = rows(face, glyphInk(face, glyph, true));
      expect(inkCount(bold), `${character} ${face.font.cellWidth}`).toBeGreaterThan(inkCount(regular));
      expect(inkCount(bold)).toBeLessThanOrEqual(2 * inkCount(regular));
      regular.forEach((row, y) => expect(runCount(bold[y]!), `${character} row ${y}`).toBeGreaterThanOrEqual(runCount(row)));
    }
  }
});

test("Property 5: every glyph keeps its runs apart and stays in the cell", () => {
  for (const face of faces) {
    const characters = [...face.glyphs.keys()];
    fc.assert(
      fc.property(fc.constantFrom(...characters), (character) => {
        const glyph = face.glyphs.get(character)!;
        const { cellWidth, lineHeight } = face.font;
        const ink = glyphInk(face, glyph, true);
        for (const [x, y] of ink) {
          expect(x >= 0 && x < cellWidth && y >= 0 && y < lineHeight).toBe(true);
        }
        const regular = plainGrid(face, glyph);
        const bold = rows(face, ink);
        regular.forEach((row, y) => {
          expect(runCount(bold[y]!)).toBeGreaterThanOrEqual(runCount(row));
          // Every regular dot is still ink.
          row.forEach((dot, x) => {
            if (dot === 1) expect(bold[y]![x]).toBe(1);
          });
        });
      }),
      { numRuns: 100 },
    );
  }
});
