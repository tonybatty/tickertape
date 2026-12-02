// Toolkit for the receipt-design mockups. Nothing here is built into the kit or the apps.
// Everything that is a receipt goes through the kit's own expand, layout, render and pngDriver.
// Where the kit lacks something (a larger face, a display face, an inverse tab, a picture), it is drawn here
// as a 1-bit Bitmap at 8 dots per mm and handed to the kit as an ordinary `image` part at 1:1, the same way
// the Morning Paper's sudoku is. The kit then lays it out and renders it with no resampling.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CURRENT_VERSION,
  PROFILE_80MM,
  componentParts,
  contextFor,
  createBitmap,
  everydaySkin,
  expand,
  fillRect,
  getDot,
  layout,
  pngDriver,
  render,
  setDot,
  standardRegistry,
  validateDeviceProfile,
  type Bitmap,
  type ImageData,
  type Page,
  type PrinterProfile,
} from "../../kit/core/src/index.js";
import { bodyFont } from "../../kit/core/src/raster/fonts/faces.js";
import { smallFace } from "../../kit/core/src/raster/fonts/faces.js";
import { PLAIN, drawText } from "../../kit/core/src/raster/text.js";
import { decodePng } from "../../kit/core/src/raster/image.js";
import { parseBdf } from "../../kit/core/src/raster/fonts/parse-bdf.js";

export const HERE = dirname(fileURLToPath(import.meta.url));
export const OUT = join(HERE, "output");
mkdirSync(OUT, { recursive: true });

export type Bmp = Bitmap;
export const mk = createBitmap;
export const ink = (b: Bmp, x: number, y: number, on = true): void => {
  if (x >= 0 && y >= 0 && x < b.width && y < b.height) setDot(b, x, y, on);
};
export const dot = (b: Bmp, x: number, y: number): number => (x < 0 || y < 0 || x >= b.width || y >= b.height ? 0 : getDot(b, x, y));

// ---- fonts -------------------------------------------------------------------------------------

export interface Bdf {
  w: number;
  h: number;
  glyphs: Map<number, string[]>;
}
export function loadBdf(file: string): Bdf {
  const parsed = parseBdf(readFileSync(join(HERE, "fonts", file), "utf8"));
  return { w: parsed.box.width, h: parsed.box.height, glyphs: parsed.glyphs };
}
export const SPLEEN = {
  s8: loadBdf("spleen-8x16.bdf"),
  s12: loadBdf("spleen-12x24.bdf"),
  s16: loadBdf("spleen-16x32.bdf"),
  s32: loadBdf("spleen-32x64.bdf"),
};

export const textWidth = (f: Bdf, text: string, scale = 1): number => Array.from(text).length * f.w * scale;

/** Draws text with a Spleen size. `on` false knocks the text out of black (for inverse tabs). */
export function drawBdf(b: Bmp, f: Bdf, x: number, y: number, text: string, scale = 1, on = true): void {
  let cx = x;
  for (const ch of Array.from(text)) {
    const rows = f.glyphs.get(ch.codePointAt(0)!) ?? f.glyphs.get(63)!;
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] !== "1") continue;
        for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) ink(b, cx + rx * scale + sx, y + ry * scale + sy, on);
      }
    });
    cx += f.w * scale;
  }
}

/** The kit's own small face (9 by 17 cell), drawn with the kit's drawText. */
export function drawSmall(b: Bmp, x: number, y: number, text: string, on = true): void {
  if (on) {
    drawText(b, smallFace, x, y, text, PLAIN);
    return;
  }
  const scratch = createBitmap(Array.from(text).length * 9, 17);
  drawText(scratch, smallFace, 0, 0, text, PLAIN);
  for (let yy = 0; yy < 17; yy++) for (let xx = 0; xx < scratch.width; xx++) if (getDot(scratch, xx, yy)) ink(b, x + xx, y + yy, false);
}
export const SMALL_W = 9;
export const SMALL_H = 17;

/** Greedy wrap at spaces; a word longer than a line is cut. Joining the lines with " " gives the text back. */
export function wrapWords(text: string, columns: number): string[] {
  const lines: string[] = [];
  let cur = "";
  for (const word of text.split(" ")) {
    if (cur === "") cur = word;
    else if (Array.from(cur).length + 1 + Array.from(word).length <= columns) cur += " " + word;
    else {
      lines.push(cur);
      cur = word;
    }
    while (Array.from(cur).length > columns) {
      lines.push(Array.from(cur).slice(0, columns).join(""));
      cur = Array.from(cur).slice(columns).join("");
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---- the display face (UnifrakturCook, rasterised by display-face.py) -----------------------------

export function loadPngBitmap(file: string): Bmp {
  const decoded = decodePng(new Uint8Array(readFileSync(file)));
  if (!decoded.ok) throw new Error(`Cannot read ${file}`);
  const b = createBitmap(decoded.width, decoded.height);
  decoded.luma.forEach((v, i) => {
    if (v < 128) setDot(b, i % decoded.width, Math.floor(i / decoded.width), true);
  });
  return b;
}
export const displayFace = (key: string): Bmp => loadPngBitmap(join(HERE, "assets", `display-${key}.png`));

// ---- bitmaps -----------------------------------------------------------------------------------

export function copyInto(target: Bmp, src: Bmp, x: number, y: number): void {
  for (let yy = 0; yy < src.height; yy++) for (let xx = 0; xx < src.width; xx++) if (getDot(src, xx, yy)) ink(target, x + xx, y + yy);
}

/** A canvas of the given size with `draw` applied. */
export function canvas(w: number, h: number, draw: (b: Bmp) => void): Bmp {
  const b = createBitmap(w, h);
  draw(b);
  return b;
}

export function stack(width: number, parts: { bmp: Bmp; align?: "left" | "center" | "right"; gapAfter?: number }[]): Bmp {
  const height = parts.reduce((s, p) => s + p.bmp.height + (p.gapAfter ?? 0), 0);
  const out = createBitmap(width, Math.max(1, height));
  let y = 0;
  for (const p of parts) {
    const x = p.align === "right" ? width - p.bmp.width : p.align === "left" ? 0 : Math.floor((width - p.bmp.width) / 2);
    copyInto(out, p.bmp, x, y);
    y += p.bmp.height + (p.gapAfter ?? 0);
  }
  return out;
}

// ---- handing a Bitmap to the kit ---------------------------------------------------------------

const DEVICE = (() => {
  const checked = validateDeviceProfile(PROFILE_80MM);
  if (!checked.ok) throw new Error("PROFILE_80MM did not validate.");
  return checked.profile;
})();

function base64(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}
export function toImageData(bitmap: Bmp): ImageData {
  const encoded = pngDriver.encode({ receipts: [bitmap] }, DEVICE);
  if (!encoded.ok) throw new Error("PNG encode failed.");
  const bytes = encoded.outputs[0]!;
  return { data: base64(bytes), width: bitmap.width, height: bitmap.height, byteSize: bytes.length };
}
export const pngBytes = (bitmap: Bmp): Uint8Array => {
  const encoded = pngDriver.encode({ receipts: [bitmap] }, DEVICE);
  if (!encoded.ok) throw new Error("PNG encode failed.");
  return encoded.outputs[0]!;
};
export const savePng = (file: string, bitmap: Bmp): void => writeFileSync(join(OUT, file), pngBytes(bitmap));

type AnyPart = Record<string, unknown>;
/** An `image` part for a Bitmap. The image is exactly as wide as it prints, so the kit does not resample it. */
export const img = (b: Bmp, alignment: "left" | "center" | "right" = "center"): AnyPart => ({ name: "image", image: toImageData(b), alignment });
/** White space of an exact height, as an all-white image part. */
export const gap = (dots: number): AnyPart => ({ name: "image", image: toImageData(createBitmap(8, Math.max(1, dots))), alignment: "left" });

// ---- composing a receipt ----------------------------------------------------------------------

export interface Paper {
  width: number;
  margin: number;
  printer: PrinterProfile;
  contentWidth: number;
}
/** A printer profile with a margin: the kit lays out in `contentWidth`, and the margin is added on both sides when drawn. */
export function paper(width: 384 | 576): Paper {
  const margin = width === 384 ? 16 : 24;
  const contentWidth = width - 2 * margin;
  return {
    width,
    margin,
    contentWidth,
    printer: { paperWidth: width, contentWidth, dotsPerMm: 8, cutterMm: 5, bandLimit: 255, printHeadWidth: width, font: bodyFont },
  };
}

export function composeDocument(parts: readonly unknown[], p: Paper): { page: Page; bitmap: Bmp; notes: number } {
  const context = contextFor(p.printer);
  if (!context.ok) throw new Error(`contextFor: ${context.message}`);
  const expanded = expand({ version: CURRENT_VERSION, parts: parts as never }, componentParts(everydaySkin), standardRegistry, undefined, context.context);
  if (!expanded.ok) throw new Error(`expand: ${expanded.errors.slice(0, 3).map((e) => `${e.path.join(".")}: ${e.message}`).join(" | ")}`);
  const laid = layout(expanded.document as never, p.printer);
  if (!laid.ok) throw new Error(`layout: ${laid.message}`);
  // The kit has no margin option, so the page is shifted by the margin before it is drawn.
  const shifted: Page = { ...laid.page, placedItems: laid.page.placedItems.map((i) => ({ ...i, x: i.x + p.margin })) };
  const drawn = render(shifted, p.printer);
  if (!drawn.ok) throw new Error(`render: ${drawn.error.message}`);
  return { page: shifted, bitmap: drawn.bitmap, notes: laid.page.layoutReport.length };
}

// ---- the ink rule ------------------------------------------------------------------------------

export interface InkResult {
  /** Fraction of the worst 20 mm by 20 mm (160 by 160 dot) window that is ink. */
  worst: number;
  x: number;
  y: number;
  inkPercentOfAll: number;
}
/**
 * The worst 160 by 160 dot window. The window may sit partly outside a small picture (paper there is white),
 * so a picture smaller than 20 mm is measured as if it stood on white paper. The rule is: no window over 85 per cent.
 */
export function worstWindow(b: Bmp, size = 160): InkResult {
  const { width: w, height: h } = b;
  const sat = new Int32Array((w + 1) * (h + 1));
  let total = 0;
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      const v = getDot(b, x, y);
      row += v;
      total += v;
      sat[(y + 1) * (w + 1) + x + 1] = sat[y * (w + 1) + x + 1]! + row;
    }
  }
  const at = (x: number, y: number): number => sat[y * (w + 1) + x]!;
  let best = 0;
  let bx = 0;
  let by = 0;
  const wx = Math.max(0, w - size);
  const wy = Math.max(0, h - size);
  for (let y0 = 0; y0 <= wy; y0++) {
    for (let x0 = 0; x0 <= wx; x0++) {
      const x1 = Math.min(w, x0 + size);
      const y1 = Math.min(h, y0 + size);
      const sum = at(x1, y1) - at(x0, y1) - at(x1, y0) + at(x0, y0);
      if (sum > best) {
        best = sum;
        bx = x0;
        by = y0;
      }
    }
  }
  return { worst: best / (size * size), x: bx, y: by, inkPercentOfAll: total / (w * h) };
}
export { fillRect };
