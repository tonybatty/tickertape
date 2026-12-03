import type { ComponentContext } from "@tickertape/core";
import type { ImageData } from "@tickertape/core";
import { addDays, dateInWords } from "./date.js";
import { puzzleFor } from "./sudoku.js";
import { pickStory, storyLines } from "./story.js";
import { drawSolution, drawSudoku, toImageData } from "./sudoku-image.js";
import { todosChildren } from "./todos.js";
import { RULE_PAD, SECTION_GAP } from "./broadsheet/rhythm.js";
import {
  coffinStub,
  gap,
  headLine,
  imprint,
  label,
  storyColumns,
  storyCredit,
  storyHead,
  storyParagraph,
  masthead,
  moon,
  news,
  riddle,
  saying,
  tarot,
  note,
  onThisDay,
  sky,
  todoPicture,
  weather,
  type BroadsheetEnv,
} from "./broadsheet/compose.js";
import type { Capabilities, PaperInput, SectionId } from "./types.js";
import { WORDS } from "./words.js";

type AnyPart = Record<string, unknown>;

export const SECTION_ORDER: readonly SectionId[] = [
  "masthead",
  "weather",
  "news",
  "onThisDay",
  "sky",
  "moon",
  "tarot",
  "story",
  "riddle",
  "saying",
  "note",
  "storyStub",
  "sudoku",
  "todos",
];

export const PRIORITY: Record<SectionId, number> = {
  masthead: 100,
  weather: 100,
  news: 100,
  sky: 100,
  storyStub: 100,
  note: 100,
  todos: 100,
  // Lowest of all: if anything is cut at all, "On this day" goes first (spec paper-calm).
  onThisDay: 1,
  moon: 20,
  story: 30,
  sudoku: 40,
  // Below every older section, so the length budget removes them first and the rest of the paper is unchanged.
  saying: 3,
  tarot: 4,
  riddle: 5,
};

/**
 * The Daily Haunt's priorities differ in one place: the tarot card sits above every other cuttable Section, so it is
 * the last of them to go (spec haunt-card-priority). Riddle, On this day, moon, story and sudoku go first, in the
 * order of their priorities. The everyday paper has no card, so its order is unchanged.
 */
export const HAUNT_PRIORITY: Record<SectionId, number> = { ...PRIORITY, tarot: 45 };

/** Cut in this order, first first. The Haunt cuts the tarot card last of these (see HAUNT_PRIORITY). */
export const CUT_ORDER: readonly SectionId[] = ["onThisDay", "saying", "tarot", "riddle", "moon", "story", "sudoku"];

/** The Sections of the slices built so far. Each slice adds its ids. */
export const SECTIONS_BUILT: readonly SectionId[] = ["masthead", "weather", "news", "onThisDay", "sky", "moon", "tarot", "sudoku", "story", "riddle", "saying", "storyStub", "note", "todos"];

export interface SectionEnv {
  context: ComponentContext;
  caps: Capabilities;
  /** The broadsheet's dress, words and QR record. */
  sheet: BroadsheetEnv;
}

/** The children of a Section's group, optional shorter variants, and a note for a Fit that is whole. */
export type SectionOutput = { children: AnyPart[]; variants?: AnyPart[][]; note?: string } | { absent: string };

const text = (value: string, bold = false): AnyPart => ({ name: "textLine", text: [{ text: value, bold }] });

export type SectionFn = (input: PaperInput, env: SectionEnv) => SectionOutput;

export const SECTION_FUNCTIONS: Partial<Record<SectionId, SectionFn>> = {
  masthead: (input, env) => ({ children: masthead(input, env.sheet) }),
  moon: (input, env) => (input.haunt ? { children: moon(input, env.sheet) } : { absent: WORDS.onlyHaunt }),
  tarot: (input, env) => (input.haunt ? { children: tarot(input, env.sheet) } : { absent: WORDS.onlyHaunt }),
  saying: (input, env) => (input.haunt ? { absent: WORDS.onlyEveryday } : { children: saying(input, env.sheet) }),
  riddle: (input, env) => ({ children: riddle(input, env.sheet) }),
  sky: (input, env) => ({ children: sky(input, env.sheet) }),
  storyStub: (input, env) => imprint(input, env.sheet),
  weather: (input, env) => (input.weather === null ? { absent: WORDS.noData } : { children: weather(input, env.sheet) }),
  news: (input, env) => (input.news === null ? { absent: WORDS.noData } : { children: news(input, env.sheet) }),
  onThisDay: (input, env) =>
    input.news === null || input.news.data.onThisDay === null ? { absent: WORDS.noData } : { children: onThisDay(input, env.sheet) },
  sudoku: (input, env) => {
    const today = toImageData(drawSudoku(puzzleFor(input.date), env.context.contentWidth).bitmap);
    const yesterday = toImageData(drawSolution(puzzleFor(addDays(input.date, -1)).solution, env.context.contentWidth).bitmap);
    const image = (data: ImageData): AnyPart => ({ name: "image", image: data, alignment: "center" });
    const head = [label(env.sheet, WORDS.sudokuHeading), headLine(env.sheet, dateInWords(input.date), 24), gap(env.sheet, RULE_PAD), image(today)];
    return { children: [...head, gap(env.sheet, RULE_PAD * 2), headLine(env.sheet, WORDS.yesterdayAnswer, 16), gap(env.sheet, RULE_PAD), image(yesterday), gap(env.sheet, SECTION_GAP)], variants: [[...head, gap(env.sheet, SECTION_GAP)]] };
  },
  story: (input, env) => {
    const story = pickStory(input.date, input.stories);
    if (story === null) return { absent: WORDS.noStory };
    const { head, paragraphs, credit } = storyLines(story);
    const body: AnyPart[] = storyColumns(env.sheet, paragraphs, input.twoColumns) ?? [];
    if (body.length === 0) {
      paragraphs.forEach((p, i) => {
        if (i > 0) body.push({ name: "blankLine" });
        body.push(...storyParagraph(env.sheet, p));
      });
    }
    return { children: [label(env.sheet, WORDS.storyHeading), ...storyHead(env.sheet, head), { name: "blankLine" }, ...body, gap(env.sheet, RULE_PAD), storyCredit(env.sheet, credit)] };
  },
  note: (input, env) => (input.note.trim() === "" ? { absent: WORDS.nothingTyped } : { children: note(input, env.sheet) }),
  todos: (input, env) => {
    const children = todosChildren(input.todos, env.caps, env.context, input.partialCut, (t) => (input.haunt ? coffinStub(t, env.sheet) : todoPicture(t, env.sheet)));
    return children === null ? { absent: WORDS.nothingTyped } : { children };
  },
};
