// The gallery shared by `pnpm gallery` and the golden image test (component-library, Requirement 19).
// Every piece of COMPONENTS is built from its `sample`, with a blank line between them.
import { COMPONENTS, componentParts } from "../src/components/index.js";
import { contextFor } from "../src/components/context.js";
import type { AcceptedSkin } from "../src/components/types.js";
import { expand } from "../src/expand.js";
import { layout } from "../src/layout/layout.js";
import { standardRegistry } from "../src/parts/index.js";
import type { Bitmap } from "../src/raster/bitmap.js";
import type { DeviceProfile } from "../src/raster/profile.js";
import { render } from "../src/raster/render.js";
import type { ReceiptDocument } from "../src/types.js";
import { CURRENT_VERSION } from "../src/version.js";

export function galleryDocument(): { version: string; parts: unknown[] } {
  const parts: unknown[] = [];
  for (const definition of COMPONENTS) {
    parts.push({ name: definition.name, ...definition.sample }, { name: "blankLine" });
  }
  parts.push({ name: "cut" });
  return { version: CURRENT_VERSION, parts };
}

export type GalleryResult = { ok: true; bitmap: Bitmap } | { ok: false; step: string; message: string };

/** Draws the gallery for one skin on one device. The step of a failure is named. */
export function renderGallery(skin: AcceptedSkin, device: DeviceProfile): GalleryResult {
  const context = contextFor(device.printer);
  if (!context.ok) return { ok: false, step: "profile", message: `${context.field}: ${context.message}` };
  const expanded = expand(galleryDocument(), componentParts(skin), standardRegistry, undefined, context.context);
  if (!expanded.ok) {
    return { ok: false, step: "expand", message: expanded.errors.map((error) => error.message).join(" | ") };
  }
  const laid = layout(expanded.document as unknown as ReceiptDocument, device.printer);
  if (!laid.ok) return { ok: false, step: "layout", message: `${laid.field}: ${laid.message}` };
  const drawn = render(laid.page, device.printer);
  if (!drawn.ok) return { ok: false, step: "render", message: drawn.error.message };
  return { ok: true, bitmap: drawn.bitmap };
}
