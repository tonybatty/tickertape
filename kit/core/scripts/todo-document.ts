// The to-do gallery shared by `pnpm gallery:todo`, the golden image test and the kit/web demo
// (stub-additions, Requirement 7). Three big stubs of different lengths, each with a tear line above and below.
import { componentParts, everydaySkin } from "../src/components/index.js";
import { contextFor } from "../src/components/context.js";
import type { AcceptedSkin } from "../src/components/types.js";
import { expand } from "../src/expand.js";
import { layout } from "../src/layout/layout.js";
import type { PrinterProfile } from "../src/layout/types.js";
import { standardRegistry } from "../src/parts/index.js";
import type { Bitmap } from "../src/raster/bitmap.js";
import { render } from "../src/raster/render.js";
import type { ReceiptDocument } from "../src/types.js";
import { CURRENT_VERSION } from "../src/version.js";

/** The to-dos in list order. The first to-do of the list is last on the paper. */
export const TODOS: readonly string[] = ["Phone the dentist", "Post Anna's parcel before the shop shuts at five", "Milk"];

/** A note line, then a big stub and a tear line for each to-do, first to-do at the bottom. */
export function todoDocument(): { version: string; parts: unknown[] } {
  const parts: unknown[] = [{ name: "textLine", text: [{ text: "Today's to-dos. Tear one off when it's done.", bold: false }] }];
  // A tear line above the first stub too, so every stub sits between two tear lines and can be torn off alone.
  parts.push({ name: "cut", style: "tear" });
  for (const title of [...TODOS].reverse()) {
    parts.push({ name: "stub", title, big: true }, { name: "cut", style: "tear" });
  }
  return { version: CURRENT_VERSION, parts };
}

export type TodoStep = "profile" | "expand" | "layout" | "render";
export type TodoDocumentResult = { ok: true; document: ReceiptDocument } | { ok: false; step: TodoStep; message: string };
export type TodoResult = { ok: true; bitmap: Bitmap } | { ok: false; step: TodoStep; message: string };

/** The to-do document expanded for one printer, ready for `layout`. */
export function expandTodo(printer: PrinterProfile, skin: AcceptedSkin = everydaySkin): TodoDocumentResult {
  const context = contextFor(printer);
  if (!context.ok) return { ok: false, step: "profile", message: `${context.field}: ${context.message}` };
  const expanded = expand(todoDocument(), componentParts(skin), standardRegistry, undefined, context.context);
  if (!expanded.ok) return { ok: false, step: "expand", message: expanded.errors.map((error) => error.message).join(" | ") };
  return { ok: true, document: expanded.document as unknown as ReceiptDocument };
}

/** Draws the to-do gallery for one printer. The step of a failure is named. */
export function renderTodo(printer: PrinterProfile, skin: AcceptedSkin = everydaySkin): TodoResult {
  const expanded = expandTodo(printer, skin);
  if (!expanded.ok) return expanded;
  const laid = layout(expanded.document, printer);
  if (!laid.ok) return { ok: false, step: "layout", message: `${laid.field}: ${laid.message}` };
  const drawn = render(laid.page, printer);
  if (!drawn.ok) return { ok: false, step: "render", message: drawn.error.message };
  return { ok: true, bitmap: drawn.bitmap };
}
