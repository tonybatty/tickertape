import {
  TWO_COLUMNS_ON,
  blit,
  columnPages,
  columnWidth,
  columnsFit,
  createBitmap,
  drawType,
  engraveLettering,
  engraveOrnament,
  fillRect,
  fitTypeSize,
  joinColumns,
  measureType,
  pictureOf,
  typeBitmap,
  typeSupports,
} from "@tickertape/core";
import type { Bitmap, TypeFaceId } from "@tickertape/core";
import type { ShownStory } from "../story.js";
import { SCREEN_TEXT } from "../text.js";
import { paragraphsOf } from "./paragraphs.js";

// The story receipt as a page of a literary supplement (spec story-supplement). Every block is drawn to dots
// and sent as an image part, so the faces print exactly. Pure: no clock, no random, no file.

/** The paper a receipt is built for: the paper width in dots, and the text columns across it. */
export interface PaperSize {
  width: number;
  columns: number;
  /** Two text columns on 80 mm paper. Defaults to `TWO_COLUMNS_ON`. 58 mm paper always has one. */
  twoColumns?: boolean | undefined;
}

export const BODY_SIZE = 20;
/** Dots from one baseline to the next. */
export const LINE_PITCH = 26;
/** The space between paragraphs. */
export const PARAGRAPH_GAP = 13;
/** The most body a page of 80 mm paper holds: 21 lines of 26 dots, about 7 cm. */
export const PAGE_DOTS = 21 * LINE_PITCH;
/** No set image is taller than this, so no part comes near the image limit. */
export const MAX_BLOCK = 600;
const FIRST_PAGE_MIN = 6 * LINE_PITCH;
const FIRST_PAGE_DOTS = 560;
const CAP_SIZE = 100;
const CAP_LINES = 3;
const RUNNING_HEAD_SIZE = 23;

/** Every serif size the module sets, so a test can check each against the 12 dot rule (`STURDY_BELOW_DOTS`). */
export const SET_TEXT: readonly { name: string; face: TypeFaceId; size: number; smallCaps?: boolean }[] = [
  { name: "label", face: "serif", size: 24, smallCaps: true },
  { name: "caption", face: "serif-italic", size: 18 },
  { name: "author", face: "serif-italic", size: 22 },
  { name: "notice", face: "serif-italic", size: 20 },
  { name: "body", face: "serif", size: BODY_SIZE },
  { name: "running head", face: "serif", size: RUNNING_HEAD_SIZE, smallCaps: true },
  { name: "first letter", face: "serif", size: CAP_SIZE },
];

type Options = { size: number; smallCaps?: boolean; tracking?: number };

/** The text with each character the face lacks drawn as its base letter, or a question mark. The story is not changed. */
export function drawable(face: TypeFaceId, text: string): string {
  let out = "";
  for (const ch of Array.from(text)) {
    if (typeSupports(face, ch)) {
      out += ch;
      continue;
    }
    const base = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    out += base !== "" && typeSupports(face, base) ? base : "?";
  }
  return out;
}

const widthOf = (face: TypeFaceId, text: string, options: Options): number => {
  const m = measureType(face, text, options);
  return m.ok ? m.width : Number.POSITIVE_INFINITY;
};

/**
 * Greedy line breaking. `room(i)` is the width of line `i`. A word wider than a line is cut where it overflows,
 * so the lines joined with no spaces always give the words back.
 */
export function wrap(face: TypeFaceId, words: readonly string[], options: Options, room: (line: number) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (let word of words) {
    for (;;) {
      const max = room(lines.length);
      const attempt = line === "" ? word : `${line} ${word}`;
      if (widthOf(face, attempt, options) <= max) {
        line = attempt;
        break;
      }
      if (line !== "") {
        lines.push(line);
        line = "";
        continue;
      }
      const chars = Array.from(word);
      let k = Math.max(1, chars.length - 1);
      while (k > 1 && widthOf(face, chars.slice(0, k).join(""), options) > max) k -= 1;
      lines.push(chars.slice(0, k).join(""));
      word = chars.slice(k).join("");
    }
  }
  if (line !== "") lines.push(line);
  return lines;
}

const wordsOf = (text: string): string[] => text.split(/\s+/).filter((w) => w !== "");

/** One row of text: a Bitmap `width` wide and `height` tall, the text on `baseline`, at the left, centre or right. */
function textRow(width: number, height: number, baseline: number, face: TypeFaceId, text: string, options: Options, at: "left" | "center" | "right" = "left", x = 0): Bitmap {
  const row = createBitmap(width, height);
  const w = widthOf(face, text, options);
  const left = at === "center" ? Math.floor((width - w) / 2) : at === "right" ? width - Math.ceil(w) : x;
  drawType(row, face, left, baseline, text, options);
  return row;
}

const blank = (width: number, height: number): Bitmap => createBitmap(width, height);

function ruleRow(width: number, height = 7): Bitmap {
  const row = createBitmap(width, height);
  fillRect(row, 0, Math.floor(height / 2), width, 1, true);
  return row;
}

/** Text over several centred rows. */
function centred(width: number, face: TypeFaceId, text: string, options: Options, height: number, baseline: number): Bitmap[] {
  const lines = wrap(face, wordsOf(drawable(face, text)), options, () => width);
  return lines.map((line) => textRow(width, height, baseline, face, line, options, "center"));
}

const LABELS = { ghost: "Ghost Stories", dark: "Dark Tales", neither: "Short Stories" } as const;
export const labelOf = (story: ShownStory): string => LABELS[story.mark];
export const readingTimeOf = (story: ShownStory): string => `A ${story.shelf} minute read`;
const isDark = (story: ShownStory): boolean => story.mark === "ghost" || story.mark === "dark";

/** The caption plate: the plate asset as a part, and the caption row. */
function plateItems(story: ShownStory, width: number, wide: boolean): (Bitmap | { part: unknown })[] {
  const picture = story.picture;
  if (picture === undefined) return [];
  const plate = wide ? picture.wide : picture.narrow;
  const caption = drawable("serif-italic", picture.caption);
  const size = fitTypeSize("serif-italic", caption, width, { max: 20, min: 18 }) ?? 18;
  return [
    { part: { name: "image", image: plate, alignment: "center" } },
    textRow(width, 30, 20, "serif-italic", caption, { size }, "center"),
  ];
}

function titleRows(width: number, title: string): Bitmap[] {
  const text = drawable("headline", title.toUpperCase());
  const words = wordsOf(text);
  let size = 30;
  for (let s = 56; s >= 30; s -= 2) {
    if (wrap("headline", words, { size: s }, () => width).length <= 3) {
      size = s;
      break;
    }
  }
  const cap = Math.round(size * 0.7);
  return wrap("headline", words, { size }, () => width).map((line) => textRow(width, cap + 12, cap + 4, "headline", line, { size }, "center"));
}

/** The first letter with any marks before it, or null when the paragraph does not start with one. */
function capOf(paragraph: string): string | null {
  const match = /^["'\u201C\u2018(]*[\p{L}\p{N}]/u.exec(paragraph);
  return match === null ? null : match[0];
}

function capBitmap(story: ShownStory, cap: string): { bitmap: Bitmap; baseline: number } {
  const text = drawable("serif", cap);
  if (isDark(story)) {
    const made = engraveLettering("serif", text, { size: CAP_SIZE });
    if (made.ok) return made;
  }
  const made = typeBitmap("serif", text, { size: CAP_SIZE });
  if (!made.ok) throw new Error("The first letter could not be set.");
  return made;
}

export interface Supplement {
  /** The parts of the receipt up to the credit line: image parts, in order. */
  parts: unknown[];
  /** Every body line as drawn. The first line starts with the first letter. */
  lines: string[];
  /** Every line of words in the set pages, in order: the head, the title, the credits, the reading time, then the body. */
  text: string[];
  /** The large first letter, with any marks before it, or null when the story has none. */
  dropCap: string | null;
  pages: number;
}

/** Sets the whole story. `story.text` is already clean for print (the build applies `cleanForPrint`). */
export function setSupplement(story: ShownStory, paper: PaperSize): Supplement {
  const wide = paper.width >= 576;
  const width = wide ? 544 : 352;
  // Two columns only on 80 mm paper, and only when a column holds enough characters (spec two-columns).
  const twoColumns = wide && (paper.twoColumns ?? TWO_COLUMNS_ON) && columnsFit("serif", BODY_SIZE, width);
  const bodyWidth = twoColumns ? columnWidth(width) : width;
  const items: (Bitmap | { part: unknown })[] = [];
  const text: string[] = [];
  const add = (...rows: Bitmap[]): void => void items.push(...rows);

  // Head: name plate, label between rules.
  const plateSize = fitTypeSize("blackletter", "Tickertape Supplement", width - 20, { max: 40, min: 20 }) ?? 20;
  const plate = typeBitmap("blackletter", "Tickertape Supplement", { size: plateSize });
  if (plate.ok) {
    text.push("Tickertape Supplement");
    const row = createBitmap(width, plate.bitmap.height + 14);
    blit(row, plate.bitmap, Math.floor((width - plate.bitmap.width) / 2), 8);
    add(row);
  }
  text.push(labelOf(story));
  add(ruleRow(width), textRow(width, 34, 25, "serif", drawable("serif", labelOf(story)), { size: 24, smallCaps: true, tracking: 2 }, "center"), ruleRow(width), blank(width, 12));
  const headHeight = items.reduce((sum, i) => sum + ("height" in i ? i.height : 0), 0);

  items.push(...plateItems(story, width, wide));
  text.push(story.title);
  add(blank(width, 14), ...titleRows(width, story.title), blank(width, 6));
  text.push(`by ${story.author}`);
  add(...centred(width, "serif-italic", `by ${story.author}`, { size: 22 }, 30, 21));
  if (story.translator !== null) {
    text.push(`Translated by ${story.translator}`);
    add(...centred(width, "serif-italic", `Translated by ${story.translator}`, { size: 22 }, 30, 21));
  }
  if (story.status === "awaiting-review") {
    text.push(SCREEN_TEXT.awaitingReview);
    add(...centred(width, "serif-italic", SCREEN_TEXT.awaitingReview, { size: 20 }, 28, 20));
  }
  text.push(readingTimeOf(story));
  add(blank(width, 6), textRow(width, 34, 25, "serif", readingTimeOf(story), { size: 24, smallCaps: true, tracking: 2 }, "center"), ruleRow(width), blank(width, 14));

  // Body.
  const paragraphs = paragraphsOf(story.text);
  const body: { rows: Bitmap[]; height: number; gap?: boolean }[] = []; // units that never split: a line, a gap, the first letter block
  const lines: string[] = [];
  const bodyOptions = { size: BODY_SIZE };
  const lineRow = (text: string, x = 0): Bitmap => textRow(bodyWidth, LINE_PITCH, 19, "serif", text, bodyOptions, "left", x);

  paragraphs.forEach((paragraph, index) => {
    if (index > 0) body.push({ rows: [blank(bodyWidth, PARAGRAPH_GAP)], height: PARAGRAPH_GAP, gap: true });
    const flat = drawable("serif", paragraph);
    const cap = index === 0 ? capOf(flat) : null;
    if (cap === null) {
      for (const line of wrap("serif", wordsOf(flat), bodyOptions, () => bodyWidth)) {
        lines.push(line);
        body.push({ rows: [lineRow(line)], height: LINE_PITCH });
      }
      return;
    }
    // Marks before the letter (an opening quote) are set at body size beside it, so the large letter is one letter.
    const letterChars = Array.from(cap);
    const marks = letterChars.slice(0, -1).join("");
    const marksWidth = marks === "" ? 0 : Math.ceil(widthOf("serif", marks, bodyOptions)) + 2;
    const letter = capBitmap(story, letterChars[letterChars.length - 1]!);
    const indent = marksWidth + letter.bitmap.width + 8;
    const rest = flat.slice(cap.length).trim();
    const set = wrap("serif", wordsOf(rest), bodyOptions, (i) => (i < CAP_LINES ? bodyWidth - indent : bodyWidth));
    const block = createBitmap(bodyWidth, CAP_LINES * LINE_PITCH);
    if (marks !== "") drawType(block, "serif", 0, 19, marks, bodyOptions);
    blit(block, letter.bitmap, marksWidth, 19 + (CAP_LINES - 1) * LINE_PITCH - letter.baseline);
    set.slice(0, CAP_LINES).forEach((line, i) => blit(block, lineRow(line, indent), 0, i * LINE_PITCH));
    body.push({ rows: [block], height: block.height });
    set.forEach((line, i) => {
      lines.push(i === 0 ? cap + line : line);
      if (i >= CAP_LINES) body.push({ rows: [lineRow(line)], height: LINE_PITCH });
    });
    if (set.length === 0) lines.push(cap);
  });

  // Pages. Only 80 mm paper breaks into pages, with a running head between them.
  let pages = 1;
  const title = drawable("serif", story.title);
  const runningHead = (page: number): Bitmap => {
    const label = `Page ${page}`;
    const options = { size: RUNNING_HEAD_SIZE, smallCaps: true, tracking: 1 };
    const row = createBitmap(width, 52);
    fillRect(row, 0, 16, width, 1, true);
    fillRect(row, 0, 44, width, 1, true);
    const labelWidth = widthOf("serif", label, options);
    if (widthOf("serif", title, options) + labelWidth + 24 <= width) {
      drawType(row, "serif", 0, 36, title, options);
      drawType(row, "serif", width - Math.ceil(labelWidth), 36, label, options);
    } else {
      drawType(row, "serif", Math.floor((width - labelWidth) / 2), 36, label, options);
    }
    return row;
  };
  const firstBudget = wide ? Math.max(FIRST_PAGE_MIN, FIRST_PAGE_DOTS - headHeight) : Number.POSITIVE_INFINITY;
  if (twoColumns) {
    // Each page holds two columns, balanced as a whole. A page is as deep as a one column page, plus up to one line.
    const stackRows = (units: { rows: Bitmap[]; height: number }[]): Bitmap => {
      const column = createBitmap(bodyWidth, Math.max(1, units.reduce((sum, u) => sum + u.height, 0)));
      let y = 0;
      for (const unit of units) for (const row of unit.rows) {
        blit(column, row, 0, y);
        y += row.height;
      }
      return column;
    };
    const set = columnPages(body, (page) => 2 * (page === 0 ? firstBudget : PAGE_DOTS) - LINE_PITCH);
    set.forEach((page, index) => {
      if (index > 0) add(runningHead(index + 1));
      add(joinColumns(stackRows(page.left), stackRows(page.right), width));
    });
    pages = Math.max(1, set.length);
  } else {
    let budget = firstBudget;
    let used = 0;
    for (const unit of body) {
      const isGap = unit.height === PARAGRAPH_GAP;
      if (used + unit.height > budget && used > 0) {
        pages += 1;
        add(runningHead(pages));
        used = 0;
        budget = PAGE_DOTS;
        if (isGap) continue;
      }
      if (isGap && used === 0) continue;
      add(...unit.rows);
      used += unit.height;
    }
  }

  // End: ornament.
  add(blank(width, 14));
  const ornament = engraveOrnament({ width: 320, height: 22 });
  const orn = createBitmap(width, 22);
  blit(orn, ornament, Math.floor((width - 320) / 2), 0);
  add(orn, blank(width, 10));

  // Pack neighbouring rows into images of at most MAX_BLOCK dots.
  const parts: unknown[] = [];
  let stack: Bitmap[] = [];
  let height = 0;
  const flush = (): void => {
    if (stack.length === 0) return;
    const canvas = createBitmap(width, height);
    let y = 0;
    for (const row of stack) {
      blit(canvas, row, 0, y);
      y += row.height;
    }
    parts.push(pictureOf(canvas, "center"));
    stack = [];
    height = 0;
  };
  for (const item of items) {
    if ("part" in item) {
      flush();
      parts.push(item.part);
      continue;
    }
    if (height + item.height > MAX_BLOCK) flush();
    stack.push(item);
    height += item.height;
  }
  flush();
  return { parts, lines, text: [...text, ...lines], dropCap: paragraphs.length > 0 ? capOf(drawable("serif", paragraphs[0]!)) : null, pages };
}

/**
 * The words of the receipt as text, for the screen reader copy of the page: the receipt is dots, so the layout has no text
 * for them. Same words as the story, with line breaks inside a paragraph made into spaces.
 */
export function readerTextOf(story: ShownStory): string {
  return [
    story.title,
    `by ${story.author}`,
    ...(story.translator === null ? [] : [`Translated by ${story.translator}`]),
    ...paragraphsOf(story.text).map((p) => p.replace(/\s+/g, " ")),
  ].join("\n");
}
