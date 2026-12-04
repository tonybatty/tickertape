import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { encode } from "fast-png";
import { CURRENT_VERSION, PROFILE_58MM, PROFILE_80MM, createBitmap, getDot, layout, render, typeBitmap, validateDeviceProfile, type Bitmap, type DeviceProfile, type ReceiptDocument } from "@tickertape/core";
import { escposDriver } from "@tickertape/core";

// `node --import ./kit/core/scripts/register.mjs story-library/scripts/real-paper-shots.ts <out folder> before|after`.
// Draws the pictures for the real-paper record: the head and tail of a receipt at 80 and 58 mm, with the knife 15 mm above the print head, and a small text line zoomed.
// "before" draws the old bytes (no head, no tail feed) and the old 0.5 threshold. Reads nothing but the kit; writes PNG files.
const [out = "records/images/round7b/print", which = "after"] = process.argv.slice(2);
const after = which === "after";
const KNIFE_DOTS = 15 * 8;

const document = {
  version: CURRENT_VERSION,
  parts: [
    { name: "textLine", text: [{ text: "THE SPEECH OF THE WIND", bold: true }] },
    { name: "textLine", text: [{ text: "by an old hand", bold: false }] },
    { name: "textLine", text: [{ text: "53 words, Dark tale, 1 min", bold: false }] },
  ],
} as unknown as ReceiptDocument;

function png(file: string, b: { width: number; height: number; data: Uint8Array }): void {
  mkdirSync(dirname(resolve(out, file)), { recursive: true });
  writeFileSync(resolve(out, file), encode({ width: b.width, height: b.height, data: b.data, depth: 8, channels: 1 }));
}

/** Grey picture from dots, `zoom` times bigger. 0 is ink, 255 paper. */
function grey(b: Bitmap, zoom: number): { width: number; height: number; data: Uint8Array } {
  const width = b.width * zoom;
  const height = b.height * zoom;
  const data = new Uint8Array(width * height).fill(255);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (getDot(b, Math.floor(x / zoom), Math.floor(y / zoom))) data[y * width + x] = 0;
  return { width, height, data };
}

function headAndTail(mm: 58 | 80): void {
  const base: DeviceProfile = mm === 80 ? PROFILE_80MM : PROFILE_58MM;
  const escpos = after ? { headFeedMm: 5, tailFeedMm: 20 } : {};
  const checked = validateDeviceProfile({ ...base, name: "shot", driver: "escpos-raster", cutter: "full", escpos });
  if (!checked.ok) throw new Error(checked.error.message);
  const laid = layout(document, base.printer);
  if (!laid.ok) throw new Error(laid.message);
  const drawn = render(laid.page, base.printer);
  if (!drawn.ok) throw new Error(drawn.error.message);
  const encoded = escposDriver.encode({ receipts: [drawn.bitmap, drawn.bitmap] }, checked.profile);
  if (!encoded.ok) throw new Error(encoded.error.message);
  const decoded = escposDriver.decode(encoded.outputs[0]!, checked.profile);
  if (!decoded.ok) throw new Error(decoded.error.message);
  // The paper as it leaves the printer: head feed, the receipt, tail feed. The cut line is KNIFE_DOTS above where the last row sat at the head.
  const first = decoded.receipts[0]!;
  const head = first.headFeedDots ?? 0;
  const tail = first.feedDots;
  const height = head + first.bitmap.height + Math.max(tail, 0) + 40;
  const sheet = createBitmap(first.bitmap.width, height);
  for (let y = 0; y < first.bitmap.height; y++) for (let x = 0; x < first.bitmap.width; x++) if (getDot(first.bitmap, x, y)) sheet.data[y * (sheet.width / 8) + (x >> 3)]! |= 0x80 >> (x & 7);
  const out2 = grey(sheet, 2);
  // Rows of the finished receipt (head + picture + tail) are laid out so row 0 is the top of the paper after the cut.
  const placed = new Uint8Array(out2.width * (out2.height + head * 2)).fill(255);
  placed.set(out2.data, head * 2 * out2.width);
  // Where the knife cuts: the last printed row sits 15 mm above the head when the job ends, then the tail feed moves it on.
  // The knife is 15 mm above the head: when the job ends the cut falls (tail feed - 15 mm) below the last row.
  const cutAt = (head + first.bitmap.height + tail - KNIFE_DOTS) * 2;
  const line = Math.max(0, Math.min(cutAt, out2.height + head * 2 - 1));
  for (let x = 0; x < out2.width; x += 8) for (let t = 0; t < 3; t++) placed[(line + t) * out2.width + x] = 0;
  png(`${which}-${mm}mm-head-tail.png`, { width: out2.width, height: out2.height + head * 2, data: placed });
}

function textZoom(): void {
  const lines: [string, "serif" | "serif-italic", number][] = [
    ["Fair, with light cloud. Source: forecast", "serif-italic", 15],
    ["What has keys but opens no door?", "serif", 17],
  ];
  const bitmaps = lines.map(([text, face, size]) => {
    const made = typeBitmap(face, text, after ? { size } : { size, coverage: 0.5 });
    if (!made.ok) throw new Error(made.error.message);
    return grey(made.bitmap, 6);
  });
  const width = Math.max(...bitmaps.map((b) => b.width));
  const height = bitmaps.reduce((sum, b) => sum + b.height + 24, 0);
  const data = new Uint8Array(width * height).fill(255);
  let y = 0;
  for (const b of bitmaps) {
    for (let row = 0; row < b.height; row++) data.set(b.data.subarray(row * b.width, (row + 1) * b.width), (y + row) * width);
    y += b.height + 24;
  }
  png(`${which}-text-zoom.png`, { width, height, data });
}

headAndTail(80);
headAndTail(58);
textZoom();
console.log(`wrote ${which} pictures to ${out}`);
