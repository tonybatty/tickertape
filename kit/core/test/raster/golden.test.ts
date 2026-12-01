import { describe, expect, it } from "vitest";
import { layout } from "../../src/layout/layout.js";
import { createBitmap, type Bitmap } from "../../src/raster/bitmap.js";
import { bodyFace, smallFace } from "../../src/raster/fonts/faces.js";
import { convertImage, type ImageKind } from "../../src/raster/image.js";
import { drawQrItem } from "../../src/raster/qr.js";
import { render } from "../../src/raster/render.js";
import { drawText, PLAIN } from "../../src/raster/text.js";
import { PROFILE_58MM, PROFILE_80MM, type DeviceProfile } from "../../src/raster/profile.js";
import { greyPng, logoImage, photoImage, sampleDocument, sketchImage } from "../../scripts/sample-document.js";
import { expectGolden } from "./golden.helpers.js";
import { qrItem } from "./qr.helpers.js";

function receipt(device: DeviceProfile): Bitmap {
  const laid = layout(sampleDocument, device.printer);
  if (!laid.ok) throw new Error(`${laid.field}: ${laid.message}`);
  const drawn = render(laid.page, device.printer);
  if (!drawn.ok) throw new Error(drawn.error.message);
  return drawn.bitmap;
}

function imageDots(image: typeof photoImage, width: number, kind: ImageKind): Bitmap {
  const converted = convertImage(image, width);
  if (!converted.ok) throw new Error(converted.error.message);
  // The golden is named for a kind, so the image must really be that kind.
  expect(converted.kind).toBe(kind);
  return converted.bitmap;
}

/** Pale paper with faint texture: every pixel is 225 or brighter, so it must stay white. */
const paleImage = greyPng(96, 48, (x, y) => 225 + ((x * 5 + y * 3) % 30));

/** "M m W w" in regular above bold, for one face. */
function boldSample(face: typeof bodyFace): Bitmap {
  const { cellWidth, lineHeight } = face.font;
  const bitmap = createBitmap(cellWidth * 12, lineHeight * 2 + 6);
  drawText(bitmap, face, cellWidth, 2, "M m W w", PLAIN);
  drawText(bitmap, face, cellWidth, lineHeight + 4, "M m W w", { ...PLAIN, bold: true });
  return bitmap;
}

describe("golden images (Requirement 14)", () => {
  it("sample receipt at 58 mm", () => expectGolden("receipt-58mm", receipt(PROFILE_58MM)));
  it("sample receipt at 80 mm", () => expectGolden("receipt-80mm", receipt(PROFILE_80MM)));

  it("a flat, nearly white image stays white", () => expectGolden("image-flat", imageDots(paleImage, 96, "flat")));
  it("a line-art image (a logo) is a clean threshold", () => expectGolden("image-lineart", imageDots(logoImage, 96, "lineart")));
  it("a pencil sketch on pale paper keeps its lines", () => expectGolden("image-sketch", imageDots(sketchImage, 96, "lineart")));
  it("a photo is dithered", () => expectGolden("image-photo", imageDots(photoImage, 96, "photo")));

  it("bold M m W w in the body face", () => expectGolden("bold-body", boldSample(bodyFace)));
  it("bold M m W w in the small face", () => expectGolden("bold-small", boldSample(smallFace)));

  it("a QR code", () => {
    const item = qrItem("https://example.com/receipt/CC-20261201-0042", 4);
    const bitmap = createBitmap(item.width, item.height);
    expect(drawQrItem(bitmap, item)).toEqual({ ok: true });
    expectGolden("qr", bitmap);
  });

  it("styled text: bold, slant, underline, inverse and scale 2", () => {
    const bitmap = createBitmap(420, 330);
    let y = 4;
    for (const style of [
      { ...PLAIN, bold: true },
      { ...PLAIN, slant: true },
      { ...PLAIN, underline: true },
      { ...PLAIN, inverse: true },
      { ...PLAIN, scale: 2 },
      { bold: true, slant: true, underline: true, inverse: false, scale: 1 },
    ]) {
      const result = drawText(bitmap, bodyFace, 12, y, "Style 123", style);
      if (!result.ok) throw new Error(result.error.message);
      y += result.height + 6;
    }
    expectGolden("styles", bitmap);
  });
});
