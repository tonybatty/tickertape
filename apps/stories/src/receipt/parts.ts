import type { ShownStory } from "../story.js";
import { SCREEN_TEXT } from "../text.js";
import { bylineOf, creditOf, stubOf, taglineOf, translatorLine } from "./format.js";
import { chunkParagraph, paragraphsOf, splitFirstParagraph } from "./paragraphs.js";

/** The longest start the dropCap piece takes. */
export const DROP_CAP_LIMIT = 600;
/** A textLine takes at most 2,000 characters, so a longer paragraph is set as several lines with no blank line between. */
export const TEXT_LINE_LIMIT = 1800;

const plain = (text: string, bold = false) => ({ name: "textLine", text: [{ text, bold }] });

/** The parts of one story's receipt, before `expand` turns the pieces into standard parts. */
export function receiptParts(story: ShownStory): readonly unknown[] {
  const translator = translatorLine(story);
  const [first, ...later] = paragraphsOf(story.text);
  const split = first === undefined ? null : splitFirstParagraph(first, DROP_CAP_LIMIT);
  return [
    { name: "masthead", title: "Tickertape", tagline: taglineOf(story) },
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
