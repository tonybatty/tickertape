// Writes kit/core/src/raster/type/outlines.generated.ts from the font files in src/raster/type/fonts/.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs kit/core/scripts/generate-outlines.ts
// It needs the dev dependency opentype.js. Nothing at run time does: the generated file is plain data.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// opentype.js ships no types, so it is loaded without them. Only this script uses it.
const opentype = createRequire(import.meta.url)("opentype.js") as {
  parse: (buffer: ArrayBuffer) => OpenTypeFont;
};

interface OpenTypeFont {
  unitsPerEm: number;
  ascender: number;
  descender: number;
  charToGlyph: (character: string) => OpenTypeGlyph;
}
interface OpenTypeGlyph {
  index: number;
  advanceWidth?: number;
  getBoundingBox: () => { y2: number };
  path: { commands: { type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number }[] };
}

const typeDir = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "raster", "type");

/** The faces. `id` is the name the kit uses; it is not the font's own name (two fonts have reserved names). */
const FACES = [
  { id: "blackletter", tolerance: 2, file: "unifraktur-maguntia/UnifrakturMaguntia-Book.ttf" },
  { id: "blackletter-heavy", tolerance: 2, file: "unifraktur-cook/UnifrakturCook-Bold.ttf" },
  { id: "headline", tolerance: 2, file: "bebas-neue/BebasNeue-Regular.ttf" },
  { id: "headline-sturdy", tolerance: 2, file: "fjalla-one/FjallaOne-Regular.ttf" },
  { id: "serif", tolerance: 4, file: "im-fell-english/IMFeENrm28P.ttf" },
  { id: "serif-italic", tolerance: 4, file: "im-fell-english/IMFeENit28P.ttf" },
] as const;

/** Printable ASCII, the extra characters the body face has, and a few accented letters. */
const CHARACTERS = [
  ...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)),
  ..."£€°éèü\u2018\u2019\u201C\u201D\u2026\u2022\u2013\u2014àâçêëîïôöûùÉÈÀÇ",
];

const EM = 1000;

type Point = [number, number];

/** Flattens the curves of a glyph into closed contours of points, in em units. */
function contours(glyph: OpenTypeGlyph, scale: number): Point[][] {
  const result: Point[][] = [];
  let current: Point[] = [];
  let at: Point = [0, 0];
  const s = (value: number | undefined): number => (value ?? 0) * scale;
  for (const c of glyph.path.commands) {
    if (c.type === "M") {
      if (current.length > 0) result.push(current);
      at = [s(c.x), s(c.y)];
      current = [at];
    } else if (c.type === "L") {
      at = [s(c.x), s(c.y)];
      current.push(at);
    } else if (c.type === "Q") {
      const [x0, y0] = at;
      const [cx, cy, x, y] = [s(c.x1), s(c.y1), s(c.x), s(c.y)];
      for (let i = 1; i <= 8; i++) {
        const t = i / 8;
        current.push([(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y]);
      }
      at = [x, y];
    } else if (c.type === "C") {
      const [x0, y0] = at;
      const [ax, ay, bx, by, x, y] = [s(c.x1), s(c.y1), s(c.x2), s(c.y2), s(c.x), s(c.y)];
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        const u = 1 - t;
        current.push([u ** 3 * x0 + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * x, u ** 3 * y0 + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * y]);
      }
      at = [x, y];
    }
  }
  if (current.length > 0) result.push(current);
  return result;
}

function distance(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy);
  if (length === 0) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  return Math.abs(dx * (a[1] - p[1]) - (a[0] - p[0]) * dy) / length;
}

/** Douglas-Peucker on an open run of points: keeps the ends and every point that sticks out more than `tolerance`. */
function simplify(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points;
  let far = 0;
  let farIndex = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = distance(points[i]!, points[0]!, points[points.length - 1]!);
    if (d > far) {
      far = d;
      farIndex = i;
    }
  }
  if (far <= tolerance) return [points[0]!, points[points.length - 1]!];
  const left = simplify(points.slice(0, farIndex + 1), tolerance);
  return [...left.slice(0, -1), ...simplify(points.slice(farIndex), tolerance)];
}

/** Contours as "x y x y ...", joined by "|". Each contour is closed by the reader. */
function pathText(glyph: OpenTypeGlyph, scale: number, tolerance: number): string {
  const texts: string[] = [];
  for (const contour of contours(glyph, scale)) {
    const closed = [...contour, contour[0]!];
    const simple = simplify(closed, tolerance).slice(0, -1);
    if (simple.length < 3) continue;
    texts.push(simple.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join(" "));
  }
  return texts.join("|");
}

const lines: string[] = [
  "// Generated by kit/core/scripts/generate-outlines.ts from the font files in ./fonts/. Do not edit by hand.",
  "// Glyph outlines, simplified, in a 1000 unit em, y up. Each glyph is [advance, contours]: closed polygons written as x y pairs, joined by a bar. The licences are beside the font files.",
  "",
  "export interface OutlineFace {",
  "  capHeight: number;",
  "  xHeight: number;",
  "  ascent: number;",
  "  descent: number;",
  "  glyphs: Readonly<Record<string, readonly [advance: number, contours: string]>>;",
  "}",
  "",
  "export const OUTLINES = {",
];

for (const face of FACES) {
  const bytes = readFileSync(join(typeDir, "fonts", face.file));
  const font = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  const scale = EM / font.unitsPerEm;
  const glyphs: string[] = [];
  const missing: string[] = [];
  for (const character of CHARACTERS) {
    const glyph = font.charToGlyph(character);
    if (glyph.index === 0 && character !== " ") {
      missing.push(character);
      continue;
    }
    glyphs.push(`    ${JSON.stringify(character)}: [${Math.round((glyph.advanceWidth ?? 0) * scale)}, ${JSON.stringify(pathText(glyph, scale, face.tolerance))}],`);
  }
  // Measured from the letters H and x, because the OS/2 values of some of these fonts are wrong.
  const capHeight = Math.round(font.charToGlyph("H").getBoundingBox().y2 * scale);
  const xHeight = Math.round(font.charToGlyph("x").getBoundingBox().y2 * scale);
  lines.push(`  ${JSON.stringify(face.id)}: {`);
  lines.push(`    capHeight: ${capHeight},`, `    xHeight: ${xHeight},`);
  lines.push(`    ascent: ${Math.round(font.ascender * scale)},`, `    descent: ${Math.round(-font.descender * scale)},`);
  lines.push("    glyphs: {", ...glyphs, "    },", "  },");
  console.log(`${face.id}: ${glyphs.length} glyphs, capHeight ${capHeight}, xHeight ${xHeight}, missing: ${missing.join("") || "none"}`);
}
lines.push("} as const satisfies Record<string, OutlineFace>;", "");
writeFileSync(join(typeDir, "outlines.generated.ts"), lines.join("\n"));
