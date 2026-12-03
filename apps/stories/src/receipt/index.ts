import { CURRENT_VERSION, componentParts, contextFor, everydaySkin, expand, standardRegistry } from "@tickertape/core";
import type { PrinterProfile, ReceiptDocument } from "@tickertape/core";
import type { ShownStory } from "../story.js";
import { receiptParts } from "./parts.js";

export type ReceiptResult = { ok: true; document: ReceiptDocument } | { ok: false; message: string };

/** One character cell in dots at the narrowest face, as in the Morning Paper: text lines keep this much paper at each side. */
const MARGIN = 12;

/** Moves every text line one cell in from the left edge. Pictures are already centred, so they are left alone. */
function indentText(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(indentText);
  if (typeof node !== "object" || node === null) return node;
  const part = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(part)) out[key] = key === "image" ? value : indentText(value);
  if (part["name"] === "textLine") out["indent"] = (typeof part["indent"] === "number" ? part["indent"] : 0) + 1;
  return out;
}

/**
 * The Receipt of one story for one printer. The everyday skin is used for every receipt: the Halloween skin makes
 * the body bold, and a whole story in bold is harder to read. A later change is this one line.
 */
export function buildReceipt(story: ShownStory, printer: PrinterProfile, options: { twoColumns?: boolean } = {}): ReceiptResult {
  try {
    // The pieces are built for a width one cell narrower each side, then moved in one cell, so the margins are equal.
    const full = printer.contentWidth ?? printer.paperWidth;
    const context = contextFor({ ...printer, contentWidth: full - 2 * MARGIN });
    if (!context.ok) return { ok: false, message: "The printer settings were not usable." };
    const expanded = expand(
      { version: CURRENT_VERSION, parts: receiptParts(story, { width: Math.min(printer.printHeadWidth, printer.paperWidth), columns: context.context.columns, twoColumns: options.twoColumns }) },
      componentParts(everydaySkin),
      standardRegistry,
      undefined,
      context.context,
    );
    if (!expanded.ok) return { ok: false, message: "The story could not be laid out." };
    return { ok: true, document: indentText(expanded.document) as unknown as ReceiptDocument };
  } catch {
    return { ok: false, message: "The story could not be laid out." };
  }
}
