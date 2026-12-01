// A small reader for the Glyph Bitmap Distribution Format (BDF), enough for Spleen.
// Used by the glyph generator and by tests. It performs no I/O: it takes the file text.

interface Box {
  width: number;
  height: number;
  xOffset: number;
  yOffset: number;
}

export interface BdfFont {
  /** FONTBOUNDINGBOX: width, height, x offset, y offset. */
  box: Box;
  /** Code point to a cell-sized grid of rows, each a string of "0" and "1" (1 is ink). */
  glyphs: Map<number, string[]>;
}

const numbers = (parts: string[]): Box => {
  const [width, height, xOffset, yOffset] = parts.map(Number) as [number, number, number, number];
  return { width, height, xOffset, yOffset };
};

export function parseBdf(text: string): BdfFont {
  const glyphs = new Map<number, string[]>();
  let box: Box | undefined;
  let encoding = -1;
  let bbx: Box | undefined;
  let bitmap: string[] | undefined;

  for (const line of text.split(/\r?\n/)) {
    const [keyword, ...rest] = line.trim().split(/\s+/);
    if (keyword === "FONTBOUNDINGBOX") {
      box = numbers(rest);
    } else if (keyword === "STARTCHAR") {
      encoding = -1;
      bbx = undefined;
      bitmap = undefined;
    } else if (keyword === "ENCODING") {
      encoding = Number(rest[0]);
    } else if (keyword === "BBX") {
      bbx = numbers(rest);
    } else if (keyword === "BITMAP") {
      bitmap = [];
    } else if (keyword === "ENDCHAR") {
      if (box === undefined || bbx === undefined || bitmap === undefined || encoding < 0) {
        throw new Error(`BDF glyph ${encoding} is incomplete.`);
      }
      glyphs.set(encoding, placeInCell(box, bbx, bitmap));
      bitmap = undefined;
    } else if (bitmap !== undefined && keyword !== undefined && keyword !== "") {
      bitmap.push(keyword);
    }
  }
  if (box === undefined) throw new Error("The BDF file has no FONTBOUNDINGBOX.");
  return { box, glyphs };
}

/** Puts a glyph's own box at its place inside the font's cell. */
function placeInCell(box: Box, bbx: Box, hexRows: string[]): string[] {
  const grid = Array.from({ length: box.height }, () => new Array<string>(box.width).fill("0"));
  const left = bbx.xOffset - box.xOffset;
  const top = box.yOffset + box.height - (bbx.yOffset + bbx.height);
  hexRows.forEach((hex, row) => {
    const bits = BigInt("0x" + hex).toString(2).padStart(hex.length * 4, "0");
    for (let col = 0; col < bbx.width; col++) {
      if (bits[col] !== "1") continue;
      const x = left + col;
      const y = top + row;
      if (y >= 0 && y < box.height && x >= 0 && x < box.width) grid[y]![x] = "1";
    }
  });
  return grid.map((row) => row.join(""));
}
