import type { ShownStory } from "../story.js";
import { creditOf } from "./format.js";
import { setSupplement, type PaperSize } from "./supplement.js";
import { ticketPart } from "./ticket.js";

export type { PaperSize } from "./supplement.js";

/**
 * The parts of one story's receipt, before `expand` turns the pieces into standard parts: the story set as
 * a page of a literary supplement (images, see `supplement.ts`), the credit line, the stub and the cut.
 * A story with no picture has no plate and no stand-in.
 */
export function receiptParts(story: ShownStory, paper: PaperSize = { width: 384, columns: 32 }): readonly unknown[] {
  // The credit is centred under the page, so it keeps the margin the pictures keep (spec paper-calm design pass).
  const credit = creditOf(story);
  const indent = Math.max(0, Math.floor((paper.columns - Array.from(credit).length) / 2));
  return [
    ...setSupplement(story, paper).parts,
    { name: "textLine", text: [{ text: credit, bold: false }], ...(indent > 0 ? { indent } : {}) },
    ticketPart(story, paper),
    { name: "cut" },
  ];
}
