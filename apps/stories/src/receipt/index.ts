import { CURRENT_VERSION, componentParts, contextFor, everydaySkin, expand, standardRegistry } from "@tickertape/core";
import type { PrinterProfile, ReceiptDocument } from "@tickertape/core";
import type { ShownStory } from "../story.js";
import { receiptParts } from "./parts.js";

export type ReceiptResult = { ok: true; document: ReceiptDocument } | { ok: false; message: string };

/**
 * The Receipt of one story for one printer. The everyday skin is used for every receipt: the Halloween skin makes
 * the body bold, and a whole story in bold is harder to read. A later change is this one line.
 */
export function buildReceipt(story: ShownStory, printer: PrinterProfile): ReceiptResult {
  try {
    const context = contextFor(printer);
    if (!context.ok) return { ok: false, message: "The printer settings were not usable." };
    const expanded = expand(
      { version: CURRENT_VERSION, parts: receiptParts(story, { width: Math.min(printer.printHeadWidth, printer.paperWidth), columns: context.context.columns }) },
      componentParts(everydaySkin),
      standardRegistry,
      undefined,
      context.context,
    );
    if (!expanded.ok) return { ok: false, message: "The story could not be laid out." };
    return { ok: true, document: expanded.document as unknown as ReceiptDocument };
  } catch {
    return { ok: false, message: "The story could not be laid out." };
  }
}
