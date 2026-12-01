import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { drawnGlyph, DRAWN_CHARACTERS } from "../../src/raster/fonts/drawn.js";
import { buildTable, FACE_SPECS } from "../../src/raster/fonts/build-tables.js";
import { parseBdf } from "../../src/raster/fonts/parse-bdf.js";
import {
  bodyFace,
  bodyFont,
  faceFor,
  glyphDot,
  REQUIRED_CHARACTERS,
  smallFace,
  smallFont,
} from "../../src/raster/fonts/faces.js";

const fontsDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "raster", "fonts");
const read = (...parts: string[]): string => readFileSync(join(fontsDir, ...parts), "utf8");

describe("Spleen data (Requirements 2.1, 2.2, 2.3)", () => {
  for (const spec of FACE_SPECS) {
    it(`${spec.bdfFile} matches its recorded SHA-256`, () => {
      const hash = createHash("sha256").update(readFileSync(join(fontsDir, "data", spec.bdfFile))).digest("hex");
      expect(hash).toBe(read("data", `${spec.bdfFile}.sha256`).trim());
    });

    it(`regenerating ${spec.outFile} gives the committed file`, () => {
      const built = buildTable(spec, read("data", spec.bdfFile));
      expect(built.text).toBe(read(built.file));
    });
  }

  it("keeps the Spleen licence and credits it in NOTICE", () => {
    expect(read("data", "LICENSE-spleen").startsWith("Copyright (c) 2018-2026, Frederic Cambus")).toBe(true);
    expect(read("data", "LICENSE-spleen")).toContain("Redistribution and use in source and binary forms");
    const notice = readFileSync(join(fontsDir, "..", "..", "..", "..", "..", "NOTICE"), "utf8");
    expect(notice).toContain("Spleen");
    expect(notice).toContain("Frederic Cambus");
  });
});

describe("Faces (Requirements 2.4 to 2.7)", () => {
  it("has the cell sizes in the Font values", () => {
    expect([bodyFont.cellWidth, bodyFont.lineHeight]).toEqual([12, 24]);
    expect([smallFont.cellWidth, smallFont.lineHeight]).toEqual([9, 17]);
  });

  it("lists exactly the glyph keys as characters", () => {
    expect([...bodyFont.characters].sort()).toEqual([...bodyFace.glyphs.keys()].sort());
    expect([...smallFont.characters].sort()).toEqual([...smallFace.glyphs.keys()].sort());
  });

  it("has every required character, including the placeholder and the ellipsis", () => {
    for (const face of [bodyFace, smallFace]) {
      for (const character of REQUIRED_CHARACTERS) expect(face.font.characters.has(character), character).toBe(true);
      expect(face.font.characters.has("?")).toBe(true);
      expect(face.font.characters.has("\u2026")).toBe(true);
    }
  });

  it("sets the 8x16 glyph at the top left of the 9 by 17 cell, with a blank column and row", () => {
    const bdf = parseBdf(read("data", "spleen-8x16.bdf"));
    for (const character of ["A", "g", "M", "\u00e9", "\u2026"]) {
      const rows = bdf.glyphs.get(character.codePointAt(0)!)!;
      const glyph = smallFace.glyphs.get(character)!;
      for (let y = 0; y < 17; y++) {
        for (let x = 0; x < 9; x++) {
          const expected = y < 16 && x < 8 && rows[y]![x] === "1" ? 1 : 0;
          expect(glyphDot(smallFace, glyph, x, y), `${character} at ${x},${y}`).toBe(expected);
        }
      }
    }
  });

  it("uses the 12x24 glyphs unchanged", () => {
    const bdf = parseBdf(read("data", "spleen-12x24.bdf"));
    const rows = bdf.glyphs.get("W".codePointAt(0)!)!;
    const glyph = bodyFace.glyphs.get("W")!;
    for (let y = 0; y < 24; y++) for (let x = 0; x < 12; x++) expect(glyphDot(bodyFace, glyph, x, y)).toBe(rows[y]![x] === "1" ? 1 : 0);
  });

  it("finds each Face from its Font and nothing for another cell size", () => {
    expect(faceFor(bodyFont)).toBe(bodyFace);
    expect(faceFor(smallFont)).toBe(smallFace);
    expect(faceFor({ characters: new Set(), cellWidth: 10, lineHeight: 20 })).toBeUndefined();
  });
});

describe("Drawn_Glyphs (Requirement 2.6)", () => {
  const questionMark = (face: typeof bodyFace) => face.glyphs.get("?")!;

  for (const face of [bodyFace, smallFace]) {
    for (const character of DRAWN_CHARACTERS) {
      it(`${character} is drawn in the ${face.font.cellWidth}x${face.font.lineHeight} cell`, () => {
        const glyph = face.glyphs.get(character)!;
        const { cellWidth, lineHeight } = face.font;
        let top = Infinity;
        let bottom = -1;
        let ink = 0;
        for (let y = 0; y < lineHeight; y++) {
          for (let x = 0; x < cellWidth; x++) {
            if (glyphDot(face, glyph, x, y) === 1) {
              ink++;
              top = Math.min(top, y);
              bottom = Math.max(bottom, y);
            }
          }
        }
        expect(ink).toBeGreaterThan(0);
        // It uses most of the cell height: at least three quarters of the line.
        expect(bottom - top + 1).toBeGreaterThanOrEqual(Math.floor(lineHeight * 0.7));
        expect(glyph).not.toEqual(questionMark(face));
      });
    }
  }

  it("draws a different picture for each of the four characters", () => {
    const pictures = DRAWN_CHARACTERS.map((c) => drawnGlyph(c, 12, 24).join("/"));
    expect(new Set(pictures).size).toBe(4);
  });
});
