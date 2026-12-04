import {
  componentParts,
  contextFor,
  cutMarks,
  escposDriver,
  expand,
  halloweenSkin,
  layout,
  partialCutRows,
  render,
  standardRegistry,
  type Bitmap,
  type Page,
  type ReceiptDocument,
} from "@tickertape/core";
import { toEscposProfile, type WebDeviceProfile } from "@tickertape/web";
import { helloDocument } from "./hello-document";

export type HelloStep = "profile" | "expand" | "layout" | "render" | "encode";

export type HelloResult =
  | { ok: true; expanded: ReceiptDocument; page: Page; bitmap: Bitmap; bytes: Uint8Array }
  | { ok: false; step: HelloStep; message: string };

const failed = (step: HelloStep, message: string): HelloResult => ({ ok: false, step, message });

/** One character cell in dots: text keeps this much paper at each side, as on the Story dispenser receipt (spec ticket-and-site-finish). */
const MARGIN = 12;

/** Moves every text line one cell in from the left edge. Pictures are centred already. */
function indentText(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(indentText);
  if (typeof node !== "object" || node === null) return node;
  const part = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(part)) out[key] = key === "image" ? value : indentText(value);
  if (part["name"] === "textLine" || part["name"] === "list" || part["name"] === "table") out["indent"] = (typeof part["indent"] === "number" ? part["indent"] : 0) + 1;
  return out;
}

/**
 * The hello receipt, made the way the apps make theirs: expand the pieces for this paper, lay out, render, encode.
 * `expanded` goes to `usePrinting`. `page`, `bitmap` and `bytes` are what the screen must show, for the tests.
 * It never throws, and names the step that failed.
 */
export function makeHello(device: WebDeviceProfile): HelloResult {
  try {
    const full = device.printer.contentWidth ?? device.printer.paperWidth;
    const context = contextFor({ ...device.printer, contentWidth: full - 2 * MARGIN });
    if (!context.ok) return failed("profile", `${context.field}: ${context.message}`);
    const expanded = expand(helloDocument, componentParts(halloweenSkin), standardRegistry, undefined, context.context);
    if (!expanded.ok) return failed("expand", expanded.errors.map((error) => error.message).join(" | "));
    const document = indentText(expanded.document) as unknown as ReceiptDocument;
    const laid = layout(document, device.printer);
    if (!laid.ok) return failed("layout", `${laid.field}: ${laid.message}`);
    const drawn = render(laid.page, device.printer);
    if (!drawn.ok) return failed("render", drawn.error.message);
    const profile = toEscposProfile(device);
    if (!profile.ok) return failed("encode", profile.error.message);
    const encoded = escposDriver.encode({ receipts: [drawn.bitmap], cuts: [partialCutRows(cutMarks(laid.page))] }, profile.profile);
    if (!encoded.ok) return failed("encode", encoded.error.message);
    return { ok: true, expanded: document, page: laid.page, bitmap: drawn.bitmap, bytes: encoded.outputs[0]! };
  } catch (error) {
    return failed("expand", error instanceof Error ? error.message : "The receipt could not be made.");
  }
}

/** Seconds the hello receipt takes to feed out after the page opens (press-feeding, Requirement 3.1). */
export const HELLO_FEED_SECONDS = 3;

/** The profile with the feed set so a receipt of `rows` dots takes HELLO_FEED_SECONDS. */
export function helloProfile(device: WebDeviceProfile, rows: number): WebDeviceProfile {
  return { ...device, web: { ...device.web, feedDotsPerSecond: Math.max(1, rows / HELLO_FEED_SECONDS) } };
}
