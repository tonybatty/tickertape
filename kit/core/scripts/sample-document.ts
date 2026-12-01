// The sample receipt shared by the sample script and the golden image test (raster-encoding,
// Requirement 15.4). It holds bold text, a table, a bar run, a QR code, one image of each
// Image_Kind and a cut. The images are made here, in code, so there is nothing to download.
import { encode } from "fast-png";
import type { ImageData, ReceiptDocument, StyledText } from "../src/types.js";
import { CURRENT_VERSION } from "../src/version.js";

const plain = (text: string): StyledText => [{ text, bold: false }];
const bold = (text: string): StyledText => [{ text, bold: true }];

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** An 8-bit greyscale PNG from a function of the pixel position. */
export function greyPng(width: number, height: number, value: (x: number, y: number) => number): ImageData {
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data[y * width + x] = value(x, y);
  const bytes = encode({ width, height, data, depth: 8, channels: 1 });
  return { data: toBase64(bytes), width, height, byteSize: bytes.length };
}

/** A photo: a soft diagonal gradient with a bright disc and some texture. */
export const photoImage: ImageData = greyPng(96, 64, (x, y) => {
  const base = 40 + ((x + y) * 175) / 160;
  const dx = x - 62;
  const dy = y - 24;
  const disc = dx * dx + dy * dy < 220 ? 70 : 0;
  const texture = ((x * 7 + y * 13) % 11) - 5;
  return Math.max(0, Math.min(255, Math.round(base + disc + texture)));
});

/** A logo: solid black shapes on white, nothing in between. */
export const logoImage: ImageData = greyPng(96, 48, (x, y) => {
  const ring = (x - 24) ** 2 + (y - 24) ** 2;
  const inRing = ring < 22 * 22 && ring > 12 * 12;
  const bar = x >= 52 && x < 90 && ((y >= 8 && y < 16) || (y >= 22 && y < 30) || (y >= 36 && y < 44));
  return inRing || bar ? 0 : 255;
});

/** A nearly white drawing: grey pencil lines on pale paper. */
export const sketchImage: ImageData = greyPng(96, 48, (x, y) => {
  const wave = Math.round(24 + 14 * Math.sin(x / 7));
  const line = Math.abs(y - wave) <= 1 || (x % 24 === 0 && y > 8 && y < 40);
  return line ? 120 : 245;
});

export const sampleDocument: ReceiptDocument = {
  version: CURRENT_VERSION,
  parts: [
    { name: "textLine", text: bold("CORNER CAFE") },
    { name: "textLine", text: plain("12 High Street, Bristol") },
    { name: "blankLine" },
    { name: "image", image: logoImage, alignment: "center", widthMm: 24 },
    { name: "blankLine" },
    {
      name: "textLine",
      text: [
        { text: "Thank you for visiting us today. ", bold: false },
        { text: "Bold words stay readable", bold: true },
        { text: " even when a line wraps to fit the paper.", bold: false },
      ],
    },
    { name: "blankLine" },
    {
      name: "table",
      columns: [{ priority: 90, minWidth: 8 }, { priority: 50, minWidth: 3 }, { priority: 80, minWidth: 5 }],
      headerRows: [[bold("Item"), bold("Qty"), bold("Price")]],
      rows: [
        [plain("Flat white"), plain("2"), plain("6.40")],
        [plain("Almond croissant"), plain("1"), plain("3.80")],
        [plain("Sparkling water"), plain("1"), plain("2.20")],
      ],
      footerRows: [[bold("Total"), plain("-"), bold("12.40")]],
    },
    { name: "blankLine" },
    { name: "textLine", text: plain("Busy-ness today:") },
    { name: "bar", value: 75 },
    { name: "bar", value: -40 },
    { name: "bar", value: 20 },
    { name: "blankLine" },
    { name: "image", image: photoImage, alignment: "center", widthMm: 36 },
    { name: "textLine", text: plain("Today's special") },
    { name: "blankLine" },
    { name: "image", image: sketchImage, alignment: "center", widthMm: 36 },
    { name: "textLine", text: plain("Pencil sketch of the shop") },
    { name: "blankLine" },
    { name: "qrCode", data: "https://example.com/receipt/CC-20261201-0042" },
    { name: "textLine", text: plain("Scan to leave a review") },
    { name: "cut" },
  ],
} as unknown as ReceiptDocument;
