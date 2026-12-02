import {
  CURRENT_VERSION,
  componentParts,
  contextFor,
  expand,
  layout,
  render,
  standardRegistry,
  type AcceptedSkin,
  type Bitmap,
  type ComponentDefinition,
  type ReceiptDocument,
} from "@tickertape/core";
import type { WebDeviceProfile } from "@tickertape/web";
import { GALLERY_TEXT } from "./gallery-text";

export type DrawResult = { ok: true; bitmap: Bitmap } | { ok: false; message: string };

/**
 * One piece in one look, made the way the apps make a receipt: expand the piece's own `sample` with the look's parts,
 * lay it out, render it. It never throws. A failure gives one plain sentence, never the kit's raw text.
 */
export function drawPiece(definition: ComponentDefinition, skin: AcceptedSkin, device: WebDeviceProfile): DrawResult {
  const failed: DrawResult = { ok: false, message: GALLERY_TEXT.drawFailed };
  try {
    const context = contextFor(device.printer);
    if (!context.ok) return failed;
    const document = { version: CURRENT_VERSION, parts: [{ name: definition.name, ...definition.sample }] };
    const expanded = expand(document, componentParts(skin), standardRegistry, undefined, context.context);
    if (!expanded.ok) return failed;
    const laid = layout(expanded.document as unknown as ReceiptDocument, device.printer);
    if (!laid.ok) return failed;
    const drawn = render(laid.page, device.printer);
    return drawn.ok ? { ok: true, bitmap: drawn.bitmap } : failed;
  } catch {
    return failed;
  }
}
