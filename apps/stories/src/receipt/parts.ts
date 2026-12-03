import type { ShownStory } from "../story.js";
import { creditOf, stubOf } from "./format.js";
import { setSupplement, type PaperSize } from "./supplement.js";

export type { PaperSize } from "./supplement.js";

/**
 * The parts of one story's receipt, before `expand` turns the pieces into standard parts: the story set as
 * a page of a literary supplement (images, see `supplement.ts`), the credit line, the stub and the cut.
 * A story with no picture has no plate and no stand-in.
 */
export function receiptParts(story: ShownStory, paper: PaperSize = { width: 384, columns: 32 }): readonly unknown[] {
  return [
    ...setSupplement(story, paper).parts,
    { name: "textLine", text: [{ text: creditOf(story), bold: false }] },
    { name: "stub", ...stubOf(story) },
    { name: "cut" },
  ];
}
