import {
  TWO_COLUMNS_ON,
  blit,
  columnPages,
  columnWidth,
  columnsFit,
  createBitmap,
  engraveCoffinBox,
  getDot,
  joinColumns,
  pictureOf,
  typeSupports,
  type Bitmap,
  type DeviceProfile,
  type TypeFaceId,
} from "@tickertape/core";
import { countdownLine } from "../countdown.js";
import { ageOf } from "../data.js";
import { addDays, dateInWords, dayOfYear } from "../date.js";
import { newsLines, onThisDayLine, stripCaptionWords } from "../news.js";
import { cardFor, isAbridged, riddleFor, sayingFor } from "../extras/picks.js";
import { moonLines } from "../moon.js";
import { skyLines } from "../sun.js";
import type { PaperInput } from "../types.js";
import { WORDS } from "../words.js";
import { weatherHeading, weatherLines } from "../weather.js";
import {
  engraveBat,
  engraveCockcrow,
  engraveGraveyard,
  engraveMoon,
  engraveNightSky,
  engraveSunrise,
  engraveSunset,
  frame,
  headline,
  italicBlock,
  namePlate,
  qrBitmap,
  sectionLabel,
  smallText,
  thinRule,
  weatherPicture,
  type Dress,
} from "./pictures.js";
import { printable, row, rule, setBlock, setLine, space, stack, sturdyOr, wrapLines } from "./type.js";

// The broadsheet's sections as `image` Parts. Each picture is drawn at the dot width it prints at, so the kit never
// resamples it. The words in a picture go in `words` (keyed by the picture's data) so tests and the page can read them.

type AnyPart = Record<string, unknown>;

export interface BroadsheetEnv {
  dress: Dress;
  profile: DeviceProfile;
  /** Picture data to the words set in it. */
  words: Map<string, string>;
  /** The address drawn as a QR picture, or null when none was. */
  qr: { data: string | null };
}

/** An `image` Part for a Bitmap, with its words recorded. */
export function pic(env: BroadsheetEnv, bitmap: Bitmap, words: string): AnyPart {
  const part = pictureOf(bitmap) as unknown as AnyPart;
  const data = (part["image"] as { data: string }).data;
  const old = env.words.get(data);
  env.words.set(data, old === undefined || old === words ? words : `${old} ${words}`);
  return part;
}

const whole = (n: number): string => String(Math.round(n) === 0 ? 0 : Math.round(n));

/** Puts `inner` in the middle of a box of `width` by `height`. */
function centred(inner: Bitmap, width: number, height: number): Bitmap {
  const out = createBitmap(width, height);
  blit(out, inner, Math.floor((width - inner.width) / 2), Math.floor((height - inner.height) / 2));
  return out;
}

/**
 * Moves the picture sideways so its ink sits in the middle of its width, under the centred name plate. The weather picture
 * is narrower than its box and the text beside it is ragged, so left-aligned they leave the block right of centre.
 */
function centreInk(inner: Bitmap): Bitmap {
  let left = inner.width;
  let right = -1;
  for (let y = 0; y < inner.height; y++) {
    for (let x = 0; x < inner.width; x++) {
      if (getDot(inner, x, y)) {
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
  }
  if (right < 0) return inner;
  const out = createBitmap(inner.width, inner.height);
  blit(out, inner, Math.round((inner.width - 1) / 2 - (left + right) / 2), 0);
  return out;
}

function leftEar(input: PaperInput, env: BroadsheetEnv, w: number, h: number): Bitmap {
  const d = env.dress;
  if (d.haunt) return frame(centred(engraveMoon({ width: w - 6, height: h - 6 }), w, h));
  if (input.weather === null) {
    return frame(centred(smallText(d, "No weather today", w - 10).bitmap, w, h));
  }
  const day = input.weather.data;
  const picture = weatherPicture(d, day.code, { width: w - 10, height: h - 30 });
  const temp = setLine("headline-sturdy", `${whole(day.highC)}\u00b0 ${whole(day.lowC)}\u00b0`, { size: 16 }).bitmap;
  return frame(stack([picture, temp], w, 3));
}

function rightEar(input: PaperInput, env: BroadsheetEnv, w: number, h: number): Bitmap {
  const d = env.dress;
  if (d.haunt) return frame(centred(engraveBat({ width: w - 6, height: h - 6 }), w, h));
  const issue = setLine("headline-sturdy", `No. ${dayOfYear(input.date)}`, { size: 18 }).bitmap;
  const price = setBlock("serif", ["PRICE", "ONE PENNY"], w - 4, { size: 15, smallCaps: true, align: "center", line: 20 });
  return frame(centred(stack([issue, price], w - 4, 4), w, h));
}

/** Name plate with an ear each side (above it on narrow paper), and the date line between double rules. */
export function masthead(input: PaperInput, env: BroadsheetEnv): AnyPart[] {
  const d = env.dress;
  const title = input.haunt ? WORDS.hauntTitle : WORDS.paperTitle;
  const issue = `No. ${dayOfYear(input.date)}`;
  let top: Bitmap;
  if (d.wide) {
    const ear = 96;
    const plate = namePlate(d, title, d.width - 2 * ear - 16);
    const h = Math.max(ear, plate.height + 8);
    top = createBitmap(d.width, h);
    blit(top, leftEar(input, env, ear, h), 0, 0);
    blit(top, rightEar(input, env, ear, h), d.width - ear, 0);
    blit(top, plate, ear + 8 + Math.floor((d.width - 2 * ear - 16 - plate.width) / 2), Math.floor((h - plate.height) / 2));
  } else {
    const ear = Math.floor((d.width - 8) / 2);
    const ears = row([leftEar(input, env, ear, 64), rightEar(input, env, ear, 64)], d.width, 8);
    top = stack([ears, namePlate(d, title, d.width, 64)], d.width, 6);
  }
  const date = printable("serif", `${input.place.name}, ${dateInWords(input.date)}, ${issue}`);
  const dateLines = smallText(d, date, d.width, "center");
  const parts: Bitmap[] = [top, space(d.width, 2), rule(d.width, "double"), dateLines.bitmap, rule(d.width, "double")];
  let words = `${title} ${input.place.name}, ${dateInWords(input.date)}, ${issue}`;
  if (input.haunt) {
    const c = italicBlock(d, countdownLine(input.date), 20, 2);
    parts.push(c.bitmap);
    words += ` ${countdownLine(input.date)}`;
  }
  return [pic(env, stack(parts, d.width, 2), words)];
}

/**
 * A short headline cut from a news sentence: the part before the first connecting word or comma, at most nine words.
 * shortcut: it cuts by rule and can leave a headline that ends mid-thought, upgrade when the feed carries real headlines.
 */
export function headlineOf(sentence: string): string {
  const head = sentence.split(/ (?:at|in|as|after|with|but|from|over|on|by|following|while) |, |; /)[0] ?? sentence;
  const words = (head.split(" ").length < 3 ? sentence : head).split(" ");
  return words.slice(0, 9).join(" ").replace(/[.,;:]+$/, "");
}

/**
 * News headline sizes. The name plate's capitals are 24 dots tall at the least (72 mm paper, everyday; 30 at 80 mm and
 * 31 at 58 mm), so every headline stays under that: the lead at most 32 (cap 23), the others at most 24 (cap 17). Spec polish-layout.
 */
export const NEWS_SIZES = {
  wide: { lead: { max: 32, min: 26 }, other: { max: 24, min: 20 } },
  narrow: { lead: { max: 30, min: 24 }, other: { max: 22, min: 18 } },
} as const;

/** One news headline in tall capitals: at most two lines, and the lead never smaller than the others. */
export function newsHeadline(d: Dress, sentence: string, lead: boolean): { bitmap: Bitmap; lines: string[]; size: number } {
  const s = NEWS_SIZES[d.wide ? "wide" : "narrow"][lead ? "lead" : "other"];
  return headline(d, headlineOf(sentence), s.max, s.min, 2);
}

export function news(input: PaperInput, env: BroadsheetEnv): AnyPart[] {
  const d = env.dress;
  const day = input.news!.data;
  const out: AnyPart[] = [pic(env, sectionLabel(d, WORDS.newsHeading), WORDS.newsHeading)];
  day.headlines.forEach((saved, i) => {
    const sentence = stripCaptionWords(saved);
    const lead = i === 0;
    const h = newsHeadline(d, sentence, lead);
    const line = italicBlock(d, sentence, lead ? 21 : 19, lead ? 3 : 2);
    const parts = i === 0 ? [h.bitmap, line.bitmap] : [thinRule(d), h.bitmap, line.bitmap];
    out.push(pic(env, stack(parts, d.width, 3), `${h.lines.join(" ")} ${line.lines.join(" ")}`));
  });
  const age = ageOf(input.news!, input.nowMs);
  const credit = newsLines(day, 1000, age).slice(day.headlines.length).join(" ");
  const small = smallText(d, credit, d.width, "center", true);
  out.push(pic(env, small.bitmap, small.lines.join(" ")));
  return out;
}

export function onThisDay(input: PaperInput, env: BroadsheetEnv): AnyPart[] {
  const d = env.dress;
  const saved = input.news!.data.onThisDay!;
  // News saved before the caption words were cleaned at parse time prints clean too.
  const text = onThisDayLine({ year: saved.year, text: stripCaptionWords(saved.text) });
  const made = smallText(d, text, d.width, "left", true);
  return [pic(env, stack([thinRule(d), made.bitmap], d.width, 3), made.lines.join(" "))];
}

export function weather(input: PaperInput, env: BroadsheetEnv): AnyPart[] {
  const d = env.dress;
  const day = input.weather!.data;
  const heading = d.haunt ? `Omens. ${weatherHeading(input.place)}` : weatherHeading(input.place);
  const lines = weatherLines(day, ageOf(input.weather!, input.nowMs));
  const pictureWidth = Math.floor(d.width * 0.42);
  const picture = weatherPicture(d, day.code, { width: pictureWidth, height: d.wide ? 96 : 84 });
  const main = smallText(d, lines.slice(0, 3).join(" "), d.width - pictureWidth - 8, "left");
  const top = centreInk(row([picture, main.bitmap], d.width, 8, "middle"));
  const rest = smallText(d, lines.slice(3).join(" "), d.width, "center", true);
  return [
    pic(env, sectionLabel(d, heading), heading),
    pic(env, stack([top, rest.bitmap], d.width, 4, "left"), `${main.lines.join(" ")} ${rest.lines.join(" ")}`),
  ];
}

export function sky(input: PaperInput, env: BroadsheetEnv): AnyPart[] {
  const d = env.dress;
  const heading = input.haunt ? WORDS.darkHeading : WORDS.skyHeading;
  const lines = skyLines(input);
  const set = (prefix: string): string | undefined => lines.find((l) => l.startsWith(prefix));
  const rise = set(WORDS.sunrise);
  const dusk = set(WORDS.sunset);
  const light = set(WORDS.daylight);
  const rest = lines.filter((l) => l !== rise && l !== dusk && l !== light);
  const bw = Math.floor((d.width - 12) / 3);
  const bh = d.wide ? 72 : 58;
  const caption = (text: string | undefined): Bitmap => {
    if (text === undefined) return space(bw, 1);
    const shown = input.haunt && text.startsWith(WORDS.sunrise) ? text.replace(WORDS.sunrise, "Cockcrow") : text;
    return setBlock("serif", wrapShort(shown, bw), bw, { size: 17, align: "center", line: 20 });
  };
  const column = (box: Bitmap, text: string | undefined): Bitmap => stack([box, caption(text)], bw, 2);
  const sun = rise !== undefined;
  const words: string[] = [];
  let picture: Bitmap;
  if (sun) {
    const left = input.haunt ? engraveCockcrow({ width: bw, height: bh }) : engraveSunrise({ width: bw, height: bh });
    picture = row([column(left, rise), column(engraveNightSky({ width: bw, height: bh }), light), column(engraveSunset({ width: bw, height: bh }), dusk)], d.width, 6);
    for (const t of [rise, light, dusk]) if (t !== undefined) words.push(input.haunt && t.startsWith(WORDS.sunrise) ? t.replace(WORDS.sunrise, "Cockcrow") : t);
  } else {
    // The sun does not rise or does not set today: one picture, and the line below says which.
    const polarDay = lines[0] === WORDS.polarDay;
    const one = polarDay ? engraveSunset({ width: bw, height: bh }) : engraveNightSky({ width: bw, height: bh });
    picture = centred(one, d.width, bh);
  }
  const text = smallText(d, rest.join(" "), d.width, "center", true);
  return [
    pic(env, sectionLabel(d, heading), heading),
    pic(env, stack([picture, text.bitmap], d.width, 4), `${words.join(" ")} ${text.lines.join(" ")}`.trim()),
  ];
}

function wrapShort(text: string, width: number): string[] {
  // "Daylight 7 h 48 min" is wider than a third of a 58 mm sheet, so break after the first word.
  const approx = Math.floor(width / 8.5);
  if (text.length <= approx) return [text];
  const at = text.indexOf(" ");
  return at < 0 ? [text] : [text.slice(0, at), text.slice(at + 1)];
}

export function moon(input: PaperInput, env: BroadsheetEnv): AnyPart[] {
  const d = env.dress;
  const lines = moonLines(input.date);
  const text = smallText(d, lines.join(" "), d.width, "center");
  const yard = engraveGraveyard({ width: d.width, height: d.wide ? 96 : 76 });
  return [
    pic(env, sectionLabel(d, WORDS.moonHeading), WORDS.moonHeading),
    pic(env, stack([text.bitmap, yard], d.width, 4), text.lines.join(" ")),
  ];
}

export function label(env: BroadsheetEnv, text: string): AnyPart {
  return pic(env, sectionLabel(env.dress, text), text);
}

/** The foot of the front page: the QR code beside the printer's line. Falls back to the kit's QR part if the code cannot be drawn. */
export function imprint(input: PaperInput, env: BroadsheetEnv): { children: AnyPart[]; note?: string } {
  const d = env.dress;
  const qr = input.storiesAddress === null ? null : qrBitmap(input.storiesAddress, env.profile, Math.floor(d.width * 0.45));
  const printer = `Printed daily on a Tickertape for ${input.place.name}.`;
  const textWidth = qr === null ? d.width : d.width - qr.width - 10;
  const head = setLine("headline-sturdy", WORDS.storyStubTitle.toUpperCase(), { size: 22 }).bitmap;
  const code = smallText(d, `${WORDS.storyStubCode}. ${WORDS.storyStubNote}.`, textWidth, qr === null ? "center" : "left");
  const line = smallText(d, printer, textWidth, qr === null ? "center" : "left", true);
  const block = stack([head, code.bitmap, line.bitmap], textWidth, 3, qr === null ? "center" : "left");
  const words = `${WORDS.storyStubTitle} ${code.lines.join(" ")} ${line.lines.join(" ")}`;
  const top = rule(d.width, input.haunt ? "thick" : "double");
  const body = qr === null ? block : row([qr, block], d.width, 10, "middle");
  const children: AnyPart[] = [pic(env, stack([top, body], d.width, 4, "left"), words)];
  if (input.storiesAddress === null) return { children, note: WORDS.noQr };
  if (qr === null) children.push({ name: "qrCode", data: input.storiesAddress });
  else env.qr.data = input.storiesAddress;
  return { children };
}

/** Cap height of the serif is about 0.68 of its size, so 19 dots gives 12 or more: the old style face holds up (STURDY_BELOW_DOTS). */
const STORY_SIZE = 19;
const STORY_LINE = 24;

/**
 * One paragraph of the story set in the old style serif, as pictures of at most 16 lines each. A paragraph with a
 * character the serif cannot draw stays kit text, so no word is changed.
 */
export function storyParagraph(env: BroadsheetEnv, paragraph: string): AnyPart[] {
  const d = env.dress;
  if (!typeSupports("serif", paragraph)) return [{ name: "textLine", text: [{ text: paragraph, bold: false }] }];
  const lines = wrapLines("serif", paragraph, d.width, { size: STORY_SIZE });
  const out: AnyPart[] = [];
  for (let at = 0; at < lines.length; at += 16) {
    const chunk = lines.slice(at, at + 16);
    out.push(pic(env, setBlock("serif", chunk, d.width, { size: STORY_SIZE, line: STORY_LINE }), chunk.join(" ")));
  }
  return out;
}

/** The space between two paragraphs of the story in two columns. */
const COLUMN_GAP = 12;
/** 80 mm paper has a content width of 552 dots; 72 mm paper (512) has 488 and stays one column, like 58 mm. */
const TWO_COLUMN_MIN_WIDTH = 544;
/** A picture of the story in two columns holds at most this many lines in each column. */
const COLUMN_PICTURE_LINES = 16;

/**
 * The whole story in two columns, balanced as a whole, as pictures of at most 16 lines a column. Returns null when the
 * story stays one column: the paper is narrow, the switch is off, a column would hold under 28 characters, or the serif
 * cannot draw a paragraph (so that no word is changed). Spec two-columns.
 */
export function storyColumns(env: BroadsheetEnv, paragraphs: readonly string[], twoColumns: boolean = TWO_COLUMNS_ON): AnyPart[] | null {
  const d = env.dress;
  if (!twoColumns || d.width < TWO_COLUMN_MIN_WIDTH || !columnsFit("serif", STORY_SIZE, d.width)) return null;
  if (paragraphs.some((p) => !typeSupports("serif", p))) return null;
  const colW = columnWidth(d.width);
  type Unit = { height: number; gap?: boolean; line?: string };
  const units: Unit[] = [];
  paragraphs.forEach((paragraph, i) => {
    if (i > 0) units.push({ height: COLUMN_GAP, gap: true });
    for (const line of wrapLines("serif", paragraph, colW, { size: STORY_SIZE })) units.push({ height: STORY_LINE, line });
  });
  const column = (list: readonly Unit[]): Bitmap => {
    const parts: Bitmap[] = [];
    let run: string[] = [];
    const flush = (): void => {
      if (run.length > 0) parts.push(setBlock("serif", run, colW, { size: STORY_SIZE, line: STORY_LINE }));
      run = [];
    };
    for (const u of list) {
      if (u.line !== undefined) run.push(u.line);
      else {
        flush();
        parts.push(space(colW, u.height));
      }
    }
    flush();
    return stack(parts, colW, 0, "left");
  };
  return columnPages(units, () => 2 * COLUMN_PICTURE_LINES * STORY_LINE).map((page) => {
    const words = [...page.left, ...page.right].flatMap((u) => (u.line === undefined ? [] : [u.line])).join(" ");
    return pic(env, joinColumns(column(page.left), column(page.right), d.width), words);
  });
}

/** The note, as an italic paragraph. Haunt: an epitaph in a frame. Text the face cannot draw stays kit text. */
export function note(input: PaperInput, env: BroadsheetEnv): AnyPart[] {
  const d = env.dress;
  const heading = input.haunt ? "Epitaph" : WORDS.noteHeading;
  const text = input.note.trim();
  const plain = (value: string): AnyPart => ({ name: "textLine", text: [{ text: value, bold: false }] });
  if (!typeSupports("serif-italic", text) || !typeSupports("serif", heading)) return [{ name: "sectionBar", title: heading }, plain(text)];
  const made = italicBlock({ ...d, width: d.width - (input.haunt ? 16 : 0) }, text, 22, 6);
  const body = input.haunt ? frame(centred(made.bitmap, d.width, made.bitmap.height + 16)) : made.bitmap;
  return [label(env, heading), pic(env, body, made.lines.join(" "))];
}

/** A to-do in the Haunt: a little coffin box and the words in the sturdy face. */
export function coffinStub(text: string, env: BroadsheetEnv): AnyPart | null {
  const d = env.dress;
  const clean = printable("headline-sturdy", text, true);
  if (clean === "" || clean.length !== text.toUpperCase().length) return null;
  const coffin = engraveCoffinOf(d);
  const width = d.width - coffin.width - 12;
  const made = headlineBlock(clean, width);
  const height = Math.max(coffin.height, made.height) + 12;
  const out = createBitmap(d.width, height);
  blit(out, coffin, 4, Math.floor((height - coffin.height) / 2));
  blit(out, made, coffin.width + 12, Math.floor((height - made.height) / 2));
  return pic(env, out, text);
}

const engraveCoffinOf = (_d: Dress): Bitmap => engraveCoffinBox({ width: 28, height: 46 });

function headlineBlock(text: string, width: number): Bitmap {
  const size = 30;
  const lines = wrapLines("headline-sturdy", text, width, { size, tracking: 1 });
  return setBlock("headline-sturdy", lines, width, { size, tracking: 1, line: 34 });
}

const plainLine = (value: string, bold = false): AnyPart => ({ name: "textLine", text: [{ text: value, bold }] });

/**
 * Lines of one face, wrapped to the width and centred, as one picture. Every word is kept: nothing is cut and no
 * ellipsis is added. Null when the face lacks a character, so the caller keeps the words as kit text.
 */
function wholeBlock(face: TypeFaceId, text: string, width: number, size: number, upper: boolean): Bitmap | null {
  const shown = (upper ? text.toUpperCase() : text).replace(/\s+/g, " ").trim();
  if (shown === "" || !typeSupports(face, shown)) return null;
  const tracking = face === "serif" ? 0 : 1;
  const lines = wrapLines(face, shown, width, { size, tracking });
  return setBlock(face, lines, width, { size, tracking, align: "center", line: Math.round(size * (face === "serif" ? 1.2 : 1)) });
}

/** A centred line, or lines, in a headline face: the sturdy one under 12 dots cap height. Kit text if the face lacks a character. */
export function headLine(env: BroadsheetEnv, text: string, size: number): AnyPart {
  const made = wholeBlock(sturdyOr(size), text, env.dress.width, size, true);
  return made === null ? plainLine(text) : pic(env, made, text);
}

/** The story's title in the headline face; the "by" and "translated by" lines in a headline face. Spec fix-pixel-font-leftovers. */
export function storyHead(env: BroadsheetEnv, head: readonly string[]): AnyPart[] {
  const d = env.dress;
  const [title, ...rest] = head;
  const out: AnyPart[] = [];
  if (title !== undefined) {
    const made = wholeBlock("headline", title, d.width, d.wide ? 40 : 32, true);
    out.push(made === null ? plainLine(title, true) : pic(env, made, title));
  }
  for (const line of rest) out.push(headLine(env, line, 18));
  return out;
}

/** The story's credit line in small italic, or kit text when the italic lacks a character. */
export function storyCredit(env: BroadsheetEnv, credit: string): AnyPart {
  if (!typeSupports("serif-italic", credit)) return plainLine(credit);
  const made = smallText(env.dress, credit, env.dress.width, "center", true);
  return pic(env, made.bitmap, made.lines.join(" "));
}

/** An everyday to-do stub: the words in the serif, large and centred, with paper above and below. Null when the serif lacks a character. */
export function todoPicture(text: string, env: BroadsheetEnv): AnyPart | null {
  const d = env.dress;
  const made = wholeBlock("serif", text, d.width, 36, false);
  if (made === null) return null;
  return pic(env, stack([space(d.width, 12), made, space(d.width, 12)], d.width, 0), text);
}

/**
 * Copied text in the serif as one picture, its line breaks kept. Kit text when the serif lacks a character, so no word
 * changes. The text is data from a book: this function only sets it.
 */
function copiedText(env: BroadsheetEnv, text: string): AnyPart[] {
  const d = env.dress;
  const lines = text.split("\n");
  if (!lines.every((l) => typeSupports("serif", l))) return lines.map((l) => plainLine(l));
  const wrapped = lines.flatMap((l) => wrapLines("serif", l, d.width, { size: STORY_SIZE }));
  return [pic(env, setBlock("serif", wrapped, d.width, { size: STORY_SIZE, line: STORY_LINE }), wrapped.join(" "))];
}

/** Today's riddle, then yesterday's answer under it, as the sudoku shows yesterday's solution. Spec paper-extras. */
export function riddle(input: PaperInput, env: BroadsheetEnv): AnyPart[] {
  const today = riddleFor(input.date);
  const yesterday = riddleFor(addDays(input.date, -1));
  return [
    label(env, WORDS.riddleHeading),
    ...copiedText(env, today.text),
    headLine(env, WORDS.yesterdayAnswer, 16),
    ...copiedText(env, yesterday.answer),
    storyCredit(env, `From ${today.book}, ${today.year}.`),
  ];
}

/** The card of the day for the Daily Haunt: name, shortened meaning, and that it is for amusement only. Spec paper-extras. */
export function tarot(input: PaperInput, env: BroadsheetEnv): AnyPart[] {
  const card = cardFor(input.date);
  return [
    label(env, WORDS.tarotHeading),
    headLine(env, card.name, 22),
    ...copiedText(env, card.shortened),
    storyCredit(env, isAbridged(card) ? `${WORDS.tarotCredit} ${WORDS.abridged}` : WORDS.tarotCredit),
  ];
}

/** The saying of the day for the Morning Paper, with its almanac year under it. Spec paper-saying. */
export function saying(input: PaperInput, env: BroadsheetEnv): AnyPart[] {
  const s = sayingFor(input.date);
  return [label(env, WORDS.sayingHeading), ...copiedText(env, s.text), storyCredit(env, `Poor Richard, ${s.almanacYear}`)];
}
