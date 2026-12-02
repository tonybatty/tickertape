import { COMPONENTS, everydaySkin, halloweenSkin } from "@tickertape/core";
import { GENERIC_58MM } from "@tickertape/web";
import { drawPiece } from "./gallery-core";
import { GALLERY_TEXT } from "./gallery-text";
import "./style.css";

// The browser glue of the gallery. Each canvas the build wrote is drawn from the kit, one dot to one canvas pixel.
// No storage, no network call. Each piece is drawn on its own, so one that fails leaves the others as they are.

const SKINS = { everyday: everydaySkin, halloween: halloweenSkin } as const;

for (const canvas of Array.from(document.querySelectorAll<HTMLCanvasElement>("canvas[data-piece]"))) {
  const definition = COMPONENTS.find((c) => c.name === canvas.dataset["piece"]);
  const skin = SKINS[canvas.dataset["look"] as keyof typeof SKINS];
  // A piece or a look the kit does not know is a failed drawing too, so the page says so and keeps the others.
  const drawn = definition === undefined || skin === undefined ? { ok: false as const, message: GALLERY_TEXT.drawFailed } : drawPiece(definition, skin, GENERIC_58MM);
  if (!drawn.ok) {
    const note = document.createElement("p");
    note.className = "draw-failed";
    note.textContent = drawn.message;
    canvas.replaceWith(note);
    continue;
  }
  const { width, height, data } = drawn.bitmap;
  const stride = Math.ceil(width / 8);
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context === null) continue;
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const ink = ((data[y * stride + (x >> 3)]! >> (7 - (x & 7))) & 1) === 1;
      const at = (y * width + x) * 4;
      image.data[at] = image.data[at + 1] = image.data[at + 2] = ink ? 0 : 255;
      image.data[at + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  canvas.dataset["drawn"] = "true";
}
