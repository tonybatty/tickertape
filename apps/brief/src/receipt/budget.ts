import type { LayoutNote, ReceiptDocument } from "@tickertape/core";
import { CUT_ORDER } from "./sections.js";
import type { Decision, SectionId } from "./types.js";

/**
 * Keeps only the Decisions of Cut_Order Sections, in the kit's order, and stops at the first other one.
 * A Decision names a Section by the index of its top-level part.
 */
export function decisionsFrom(
  report: readonly LayoutNote[],
  ids: readonly SectionId[],
): { decisions: Decision[]; stoppedEarly: boolean } {
  const decisions: Decision[] = [];
  for (const note of report) {
    if (note.kind !== "part-removed" && note.kind !== "variant-used") continue;
    const path = note.path;
    const index = path.length === 2 && path[0] === "parts" && typeof path[1] === "number" ? path[1] : -1;
    const id = index >= 0 ? ids[index] : undefined;
    if (id === undefined || !CUT_ORDER.includes(id)) return { decisions, stoppedEarly: true };
    if (note.kind === "part-removed") decisions.push({ kind: "removed", index });
    else decisions.push({ kind: "variant", index, use: Number(note["variant"]) });
  }
  return { decisions, stoppedEarly: false };
}

/** A new document with the Decisions applied. The input is not changed. */
export function applyDecisions(document: ReceiptDocument, decisions: readonly Decision[]): ReceiptDocument {
  const removed = new Set(decisions.filter((d) => d.kind === "removed").map((d) => d.index));
  const parts: unknown[] = [];
  document.parts.forEach((part, index) => {
    if (removed.has(index)) return;
    const variant = decisions.find((d) => d.kind === "variant" && d.index === index);
    if (variant !== undefined && variant.kind === "variant") {
      const p = part as Record<string, unknown>;
      const list = Array.isArray(p["variants"]) ? (p["variants"] as Record<string, unknown>[]) : [];
      const chosen = list[variant.use - 1];
      if (chosen !== undefined) {
        const { variants: _ignored, ...rest } = chosen as Record<string, unknown>;
        parts.push({ ...rest, ...(p["priority"] !== undefined ? { priority: p["priority"] } : {}) });
        return;
      }
    }
    parts.push(part);
  });
  return { ...document, parts: parts as ReceiptDocument["parts"] };
}
