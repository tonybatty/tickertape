import type { Bitmap } from "../raster/bitmap.js";
import { encode } from "fast-png";
import type { ImagePart } from "../types.js";

/**
 * A drawing as an `image` Part, so it joins the one receipt picture. The image is a 1-bit PNG with
 * ink black and paper white. It is not stretched: the Part has no `fill` and no `widthMm`, so the
 * layout keeps its width (or scales it down with a note when the paper is narrower), and the dots
 * printed are the dots drawn.
 */
export function pictureOf(bitmap: Bitmap, alignment: "left" | "center" | "right" = "center"): ImagePart {
  // In a PNG a 0 bit is black, so ink (1) is written as 0, as the PNG Driver does.
  const bytes = encode({ width: bitmap.width, height: bitmap.height, data: bitmap.data.map((byte) => ~byte & 0xff), depth: 1, channels: 1 });
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return {
    name: "image",
    image: { data: btoa(binary), width: bitmap.width, height: bitmap.height, byteSize: bytes.length },
    alignment,
  } as ImagePart;
}
