import type { Page } from "../layout/types.js";

// Cut marks (stub-additions, Requirement 4.2 and 4.3). A Page's rows are the Bitmap's rows, so a
// mark's `row` is where the paper below the tear line or partial cut begins in the Bitmap.

export interface CutMark {
  style: "tear" | "partial";
  row: number;
}

/** One mark for each tear or partial cut of a Page, in ascending row order. A full cut has none. */
export function cutMarks(page: Page): CutMark[] {
  const marks: CutMark[] = [];
  for (const item of page.placedItems) {
    if (item.kind !== "cut" || item.cutStyle === undefined) continue;
    marks.push({ style: item.cutStyle, row: item.y + item.height });
  }
  return marks.sort((a, b) => a.row - b.row);
}

/** The rows of the partial cuts, for `Job.cuts`. */
export function partialCutRows(marks: readonly CutMark[]): number[] {
  return marks.filter((mark) => mark.style === "partial").map((mark) => mark.row);
}
