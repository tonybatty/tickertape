import type { ShownStory } from "../story.js";
import { SCREEN_TEXT } from "../text.js";
import { bylineOf, creditOf, stubOf, taglineOf, translatorLine } from "./format.js";
import { chunkParagraph, paragraphsOf, splitFirstParagraph } from "./paragraphs.js";

/** The longest start the dropCap piece takes. */
export const DROP_CAP_LIMIT = 600;
/** A textLine takes at most 2,000 characters, so a longer paragraph is set as several lines with no blank line between. */
export const TEXT_LINE_LIMIT = 1800;

const plain = (text: string, bold = false) => ({ name: "textLine", text: [{ text, bold }] });

/** The paper a receipt is built for: the print head in dots, and the text columns across it. */
export interface PaperSize {
  width: number;
  columns: number;
}

/**
 * The picture of a story as parts: the plate, its caption in the middle of the line, and a blank line.
 * No picture gives no parts, and no stand-in. A 576 dot head takes the 80 mm plate, a narrower one the 58 mm plate.
 */
export function pictureParts(story: ShownStory, paper: PaperSize): readonly unknown[] {
  const picture = story.picture;
  if (picture === undefined) return [];
  const plate = paper.width >= 576 ? picture.wide : picture.narrow;
  const indent = Math.max(0, Math.floor((paper.columns - picture.caption.length) / 2));
  return [
    { name: "image", image: plate, alignment: "center" },
    { name: "textLine", text: [{ text: picture.caption, bold: false }], ...(indent > 0 ? { indent } : {}) },
    { name: "blankLine" },
  ];
}

/** The parts of one story's receipt, before `expand` turns the pieces into standard parts. */
export function receiptParts(story: ShownStory, paper: PaperSize = { width: 384, columns: 32 }): readonly unknown[] {
  const translator = translatorLine(story);
  const [first, ...later] = paragraphsOf(story.text);
  const split = first === undefined ? null : splitFirstParagraph(first, DROP_CAP_LIMIT);
  return [
    { name: "masthead", title: "Tickertape", tagline: taglineOf(story) },
    ...pictureParts(story, paper),
    plain(story.title, true),
    plain(bylineOf(story)),
    ...(translator === null ? [] : [plain(translator)]),
    ...(story.status === "awaiting-review" ? [plain(SCREEN_TEXT.awaitingReview)] : []),
    { name: "ornament", length: "short" },
    { name: "blankLine" },
    ...(split === null ? [] : [{ name: "dropCap", text: split.cap }]),
    ...(split === null || split.rest === "" ? [] : chunkParagraph(split.rest, TEXT_LINE_LIMIT).map((t) => plain(t))),
    ...later.flatMap((p) => [{ name: "blankLine" }, ...chunkParagraph(p, TEXT_LINE_LIMIT).map((t) => plain(t))]),
    { name: "blankLine" },
    { name: "ornament", length: "full" },
    plain(creditOf(story)),
    { name: "stub", ...stubOf(story) },
    { name: "cut" },
  ];
}
