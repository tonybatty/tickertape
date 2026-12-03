import { STURDY_BELOW_DOTS, blit, createBitmap, fillRect, measureType, typeBitmap, typeSupports, type Bitmap, type TypeFaceId } from "@tickertape/core";

// Small typesetting tools for the broadsheet: wrap words, set a block, stack and place bitmaps.
// Everything returns dots. Nothing here reads a clock or a random value.

/** The text with every character the face lacks swapped for its plain form, or dropped. Capitals-only faces get capitals. */
export function printable(face: TypeFaceId, text: string, upper = false): string {
  const source = upper ? text.toUpperCase() : text;
  let out = "";
  for (const ch of Array.from(source)) {
    if (typeSupports(face, ch)) {
      out += ch;
      continue;
    }
    const plain = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (plain !== ch && typeSupports(face, plain)) out += plain;
    else if (ch === "\u2013" || ch === "\u2212") out += "-";
    else if (/\s/.test(ch)) out += " ";
  }
  return out.replace(/\s+/g, " ").trim();
}

/** The cap height of the face at `size`, in dots: the ink above the baseline of "H". */
export function capDots(face: TypeFaceId, size: number): number {
  const m = measureType(face, "H", { size });
  return m.ok ? m.above : 0;
}

/** The headline face, or the sturdy one when its capitals would be under `STURDY_BELOW_DOTS` tall at `size`. */
export const sturdyOr = (size: number): "headline" | "headline-sturdy" => (capDots("headline", size) < STURDY_BELOW_DOTS ? "headline-sturdy" : "headline");

export interface SetOptions {
  size: number;
  smallCaps?: boolean;
  tracking?: number;
}

/** The width of the text in dots, 0 when it is empty. */
export function widthOf(face: TypeFaceId, text: string, options: SetOptions): number {
  if (text === "") return 0;
  const m = measureType(face, text, options);
  return m.ok ? m.width : 0;
}

/** Greedy wrap at spaces. A word wider than `maxWidth` is cut by characters. */
export function wrapLines(face: TypeFaceId, text: string, maxWidth: number, options: SetOptions): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(" ")) {
    if (word === "") continue;
    let w = word;
    while (widthOf(face, w, options) > maxWidth && Array.from(w).length > 1) {
      if (current !== "") {
        lines.push(current);
        current = "";
      }
      const chars = Array.from(w);
      let n = chars.length - 1;
      while (n > 1 && widthOf(face, chars.slice(0, n).join(""), options) > maxWidth) n--;
      lines.push(chars.slice(0, n).join(""));
      w = chars.slice(n).join("");
    }
    const joined = current === "" ? w : `${current} ${w}`;
    if (current === "" || widthOf(face, joined, options) <= maxWidth) current = joined;
    else {
      lines.push(current);
      current = w;
    }
  }
  if (current !== "") lines.push(current);
  return lines;
}

/** One line of type as a Bitmap just big enough for its ink, plus the rows above and below the baseline. */
export function setLine(face: TypeFaceId, text: string, options: SetOptions): { bitmap: Bitmap; baseline: number } {
  const made = text === "" ? undefined : typeBitmap(face, text, options);
  if (made === undefined || !made.ok) return { bitmap: createBitmap(1, 1), baseline: 0 };
  return made;
}

export type Align = "left" | "center" | "right";

const xFor = (align: Align, width: number, inner: number): number => (align === "left" ? 0 : align === "right" ? width - inner : Math.floor((width - inner) / 2));

/** Lines of one face, each on its own row of `line` dots, as one Bitmap `width` wide. */
export function setBlock(face: TypeFaceId, lines: readonly string[], width: number, options: SetOptions & { align?: Align; line: number }): Bitmap {
  const { align = "left", line, ...type } = options;
  const out = createBitmap(width, Math.max(1, lines.length * line));
  lines.forEach((text, i) => {
    const made = setLine(face, text, type);
    // The baseline sits about three quarters down the row, so descenders have room.
    const baseline = i * line + Math.round(line * 0.75);
    blit(out, made.bitmap, xFor(align, width, made.bitmap.width), baseline - made.baseline);
  });
  return out;
}

/** Wraps `text` to `width` and sets it. */
export function setText(face: TypeFaceId, text: string, width: number, options: SetOptions & { align?: Align; line: number }): { bitmap: Bitmap; lines: string[] } {
  const lines = wrapLines(face, text, width, options);
  return { bitmap: setBlock(face, lines, width, options), lines };
}

/** Bitmaps one under another in a Bitmap `width` wide, `gap` dots between. */
export function stack(parts: readonly Bitmap[], width: number, gap = 0, align: Align = "center"): Bitmap {
  const list = parts.filter((p) => p.height > 0);
  const height = Math.max(1, list.reduce((sum, p) => sum + p.height, 0) + gap * Math.max(0, list.length - 1));
  const out = createBitmap(width, height);
  let y = 0;
  for (const p of list) {
    blit(out, p, xFor(align, width, p.width), y);
    y += p.height + gap;
  }
  return out;
}

/** A blank band. */
export const space = (width: number, height: number): Bitmap => createBitmap(width, Math.max(1, height));

/** A rule across `width`. thin is 1 dot, double is two thin ones 2 dots apart, thick is 4 dots (a mourning rule). */
export function rule(width: number, kind: "thin" | "double" | "thick"): Bitmap {
  const height = kind === "thin" ? 1 : kind === "double" ? 4 : 4;
  const out = createBitmap(width, height);
  if (kind === "thin") fillRect(out, 0, 0, width, 1, true);
  else if (kind === "double") {
    fillRect(out, 0, 0, width, 1, true);
    fillRect(out, 0, 3, width, 1, true);
  } else fillRect(out, 0, 0, width, 4, true);
  return out;
}

/** Bitmaps side by side, top aligned or centred, with `gap` between. The row is `width` wide and the parts start at the left. */
export function row(parts: readonly Bitmap[], width: number, gap: number, valign: "top" | "middle" = "top"): Bitmap {
  const height = Math.max(1, ...parts.map((p) => p.height));
  const out = createBitmap(width, height);
  let x = 0;
  for (const p of parts) {
    blit(out, p, x, valign === "top" ? 0 : Math.floor((height - p.height) / 2));
    x += p.width + gap;
  }
  return out;
}

/** A frame one dot thick round a Bitmap's whole area. */
export function frame(bitmap: Bitmap, thickness = 1): Bitmap {
  fillRect(bitmap, 0, 0, bitmap.width, thickness, true);
  fillRect(bitmap, 0, bitmap.height - thickness, bitmap.width, thickness, true);
  fillRect(bitmap, 0, 0, thickness, bitmap.height, true);
  fillRect(bitmap, bitmap.width - thickness, 0, thickness, bitmap.height, true);
  return bitmap;
}
