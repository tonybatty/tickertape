// Glyphs that Spleen does not contain, drawn in code (raster-encoding, Requirement 2.6).
// Each is a box or a cross that spans most of the cell's height, so it reads as one character.

/** The characters this module draws. The generator uses them only when the BDF lacks the character. */
export const DRAWN_CHARACTERS = ["\u2610", "\u2611", "\u2612", "\u2717"] as const; // ☐ ☑ ☒ ✗

type Grid = boolean[][];

const newGrid = (w: number, h: number): Grid => Array.from({ length: h }, () => new Array<boolean>(w).fill(false));

function plot(g: Grid, x: number, y: number, t: number): void {
  for (let dy = 0; dy < t; dy++) {
    for (let dx = 0; dx < t; dx++) {
      if (g[y + dy]?.[x + dx] !== undefined) g[y + dy]![x + dx] = true;
    }
  }
}

function line(g: Grid, x0: number, y0: number, x1: number, y1: number, t: number): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    plot(g, Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), t);
  }
}

/**
 * Draws one of the DRAWN_CHARACTERS in a w by h grid. The box is `w - 2` wide and about
 * three quarters of the height tall. Stroke thickness is 2 dots from a width of 12, else 1.
 */
export function drawnGlyph(character: string, w: number, h: number): string[] {
  const t = w >= 12 ? 2 : 1;
  const g = newGrid(w, h);
  const boxW = w - 2;
  const boxH = Math.round(h * 0.75);
  const x0 = 1;
  const y0 = Math.floor((h - boxH) / 2);
  const x1 = x0 + boxW - t;
  const y1 = y0 + boxH - t;

  const box = (): void => {
    for (let x = x0; x <= x1; x++) {
      plot(g, x, y0, t);
      plot(g, x, y1, t);
    }
    for (let y = y0; y <= y1; y++) {
      plot(g, x0, y, t);
      plot(g, x1, y, t);
    }
  };

  const inset = t + 1;
  if (character === "\u2610") {
    box();
  } else if (character === "\u2611") {
    box();
    const midX = x0 + Math.floor(boxW / 3);
    line(g, x0 + inset, y0 + Math.floor(boxH / 2), midX, y1 - inset, t);
    line(g, midX, y1 - inset, x1 - inset, y0 + inset, t);
  } else if (character === "\u2612") {
    box();
    line(g, x0 + inset, y0 + inset, x1 - inset, y1 - inset, t);
    line(g, x1 - inset, y0 + inset, x0 + inset, y1 - inset, t);
  } else if (character === "\u2717") {
    line(g, x0, y0, x1, y1, t);
    line(g, x1, y0, x0, y1, t);
  } else {
    throw new Error(`No drawn glyph for ${character}.`);
  }
  return g.map((row) => row.map((on) => (on ? "1" : "0")).join(""));
}
