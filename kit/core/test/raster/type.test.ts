import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  STURDY_BELOW_DOTS,
  TYPE_FACES,
  createBitmap,
  drawType,
  fitTypeSize,
  measureType,
  typeBitmap,
  typeSupports,
  type TypeFaceId,
} from "../../src/index.js";

const fontsDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "raster", "type", "fonts");
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");

/** Each font file, its licence, and the faces made from it. */
const FONTS = [
  { dir: "unifraktur-maguntia", file: "UnifrakturMaguntia-Book.ttf" },
  { dir: "unifraktur-cook", file: "UnifrakturCook-Bold.ttf" },
  { dir: "bebas-neue", file: "BebasNeue-Regular.ttf" },
  { dir: "fjalla-one", file: "FjallaOne-Regular.ttf" },
  { dir: "im-fell-english", file: "IMFeENrm28P.ttf" },
  { dir: "im-fell-english", file: "IMFeENit28P.ttf" },
];

describe("typefaces", () => {
  // Feature: receipt-type-and-engraving, Property 2: Every font has its licence
  it.each(FONTS)("$file ships with its licence file (SIL Open Font License 1.1)", ({ dir, file }) => {
    expect(existsSync(join(fontsDir, dir, file))).toBe(true);
    const licence = readFileSync(join(fontsDir, dir, "OFL.txt"), "utf8");
    expect(licence).toContain("SIL OPEN FONT LICENSE Version 1.1");
    expect(licence).toMatch(/^Copyright/);
  });

  // Feature: receipt-type-and-engraving, Property 3: Faces cover ASCII
  it.each(TYPE_FACES)("%s has every printable ASCII character", (face) => {
    expect(typeSupports(face, ASCII)).toBe(true);
  });

  // Feature: receipt-type-and-engraving, Property 1: Type is one-bit and repeatable
  it.each(TYPE_FACES)("%s draws one-bit dots the same way every time", (face) => {
    const a = typeBitmap(face, "The Daily Haunt 0123", { size: 24 });
    const b = typeBitmap(face, "The Daily Haunt 0123", { size: 24 });
    if (!a.ok || !b.ok) throw new Error("no bitmap");
    expect(a.bitmap.data).toEqual(b.bitmap.data);
    expect(a.bitmap.data.some((byte) => byte !== 0)).toBe(true);
  });

  // Feature: receipt-type-and-engraving, Property 5: Small capitals are smaller capitals
  it("small capitals are narrower than capitals, and drawn from the serif", () => {
    const caps = measureType("serif", "SECTION", { size: 20 });
    const small = measureType("serif", "Section", { size: 20, smallCaps: true });
    if (!caps.ok || !small.ok) throw new Error("no measure");
    expect(small.width).toBeLessThan(caps.width);
    expect(small.above).toBeLessThanOrEqual(caps.above);
  });

  // Feature: receipt-type-and-engraving, Property 4: A missing glyph draws nothing
  it("a missing character is a failure, and nothing is drawn", () => {
    const target = createBitmap(100, 40);
    const result = drawType(target, "headline", 0, 30, "a\u2603", { size: 30 });
    expect(result.ok).toBe(false);
    expect(target.data.every((byte) => byte === 0)).toBe(true);
  });

  it("a size that is not a whole number is a failure", () => {
    expect(typeBitmap("serif", "x", { size: 0 }).ok).toBe(false);
    expect(typeBitmap("serif", "x", { size: 2.5 }).ok).toBe(false);
  });

  it("clips ink outside the target instead of failing", () => {
    expect(drawType(createBitmap(10, 10), "headline", 5, 8, "WIDE", { size: 40 }).ok).toBe(true);
  });

  // Feature: receipt-type-and-engraving, Property 7: Fitting is the biggest fit
  it("fitTypeSize returns the biggest size that fits, or undefined", () => {
    const size = fitTypeSize("blackletter", "The Morning Paper", 300, { max: 100, min: 10 });
    expect(size).toBeDefined();
    const fits = measureType("blackletter", "The Morning Paper", { size: size! });
    const bigger = measureType("blackletter", "The Morning Paper", { size: size! + 1 });
    if (!fits.ok || !bigger.ok) throw new Error("no measure");
    expect(fits.width).toBeLessThanOrEqual(300);
    expect(bigger.width).toBeGreaterThan(300);
    expect(fitTypeSize("blackletter", "The Morning Paper", 5, { max: 100, min: 10 })).toBeUndefined();
  });

  // Feature: receipt-type-and-engraving, Property 6: The sturdy face stays legible
  // Fine strokes break up on small figures. At a cap height of STURDY_BELOW_DOTS - 2 the sturdy face
  // must still tell all ten figures and 26 capitals apart, which is what "legible" is checked as here.
  it("headline-sturdy keeps figures and capitals apart at a cap height below 12 dots", () => {
    const face: TypeFaceId = "headline-sturdy";
    const size = Math.round(((STURDY_BELOW_DOTS - 2) / 0.834));
    const seen = new Map<string, string>();
    for (const character of "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
      const made = typeBitmap(face, character, { size });
      if (!made.ok) throw new Error(character);
      if (character === "H") expect(made.bitmap.height).toBeLessThan(STURDY_BELOW_DOTS);
      const key = `${made.bitmap.width}x${made.bitmap.height}:${Array.from(made.bitmap.data).join(",")}`;
      expect(seen.get(key), `${character} looks the same as ${seen.get(key)}`).toBeUndefined();
      seen.set(key, character);
    }
  });
});
