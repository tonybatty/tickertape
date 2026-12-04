import { blit, createBitmap, drawType, fillRect, measureType, pictureOf } from "@tickertape/core";
import type { Bitmap, TypeFaceId } from "@tickertape/core";
import type { ShownStory } from "../story.js";
import { stubOf } from "./format.js";
import { drawable, type PaperSize } from "./supplement.js";

// The story ticket (spec ticket-and-site-finish). The kit's stub part moves in whole 12 dot cells, so it cannot be
// centred within one dot. This draws the ticket as one picture the width of the set pages, which the paper centres.
// The picture is 16 dots narrower than the paper each side, and its dashed rules fill it, so they sit 16 dots in.

/** Dots of paper between the paper edge and the rule, on each side: the margin the set pages keep. */
export const TICKET_INSET = 16;
const DASH = 8;

/** The ticket's three lines of words, in order. */
export const ticketText = (story: ShownStory): string[] => {
  const stub = stubOf(story);
  return [stub.title, stub.code, stub.note];
};

/** A dashed rule `width` dots across: the first dash starts at dot 0 and the last ends at the last dot. */
function dashedRule(width: number): Bitmap {
  const row = createBitmap(width, 7);
  const count = Math.max(2, Math.round((width + DASH) / (2 * DASH)));
  for (let i = 0; i < count; i += 1) fillRect(row, Math.round((i * (width - DASH)) / (count - 1)), 2, DASH, 2, true);
  return row;
}

/** One line of text with its ink centred in `width` dots, to the dot. */
function centredRow(width: number, text: string, face: TypeFaceId, size: number, smallCaps: boolean): Bitmap {
  const row = createBitmap(width, 32);
  const options = smallCaps ? { size, smallCaps } : { size };
  const m = measureType(face, drawable(face, text), options);
  const w = m.ok ? Math.ceil(m.width) : 0;
  drawType(row, face, Math.floor((width - w) / 2), 23, drawable(face, text), options);
  return row;
}

/** The ticket as an image part, centred on the paper. */
export function ticketPart(story: ShownStory, paper: PaperSize): unknown {
  const width = paper.width >= 576 ? 544 : 352;
  const [title, code, note] = ticketText(story) as [string, string, string];
  const rows = [
    dashedRule(width),
    createBitmap(width, 6),
    centredRow(width, title, "serif", 24, true),
    centredRow(width, code, "serif", 24, false),
    centredRow(width, note, "serif-italic", 20, false),
    createBitmap(width, 6),
    dashedRule(width),
  ];
  const canvas = createBitmap(width, rows.reduce((sum, r) => sum + r.height, 0));
  let y = 0;
  for (const row of rows) {
    blit(canvas, row, 0, y);
    y += row.height;
  }
  return pictureOf(canvas, "center");
}
