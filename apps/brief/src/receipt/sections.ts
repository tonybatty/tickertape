import type { ComponentContext } from "@tickertape/core";
import type { ImageData } from "@tickertape/core";
import { addDays, dateInWords } from "./date.js";
import { puzzleFor } from "./sudoku.js";
import { pickStory, storyLines } from "./story.js";
import { countdownLine } from "./countdown.js";
import { moonLines } from "./moon.js";
import { drawSolution, drawSudoku, toImageData } from "./sudoku-image.js";
import { skyLines } from "./sun.js";
import { todosChildren } from "./todos.js";
import { ageOf } from "./data.js";
import { weatherHeading, weatherLines } from "./weather.js";
import { newsLines, onThisDayLine } from "./news.js";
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
  "sudoku",
  "story",
  "storyStub",
  "note",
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
  onThisDay: 10,
  moon: 20,
  story: 30,
  sudoku: 40,
};

/** Cut in this order, first first. */
export const CUT_ORDER: readonly SectionId[] = ["onThisDay", "moon", "story", "sudoku"];

/** The Sections of the slices built so far. Each slice adds its ids. */
export const SECTIONS_BUILT: readonly SectionId[] = ["masthead", "weather", "news", "onThisDay", "sky", "moon", "sudoku", "story", "storyStub", "note", "todos"];

export interface SectionEnv {
  context: ComponentContext;
  caps: Capabilities;
}

/** The children of a Section's group, optional shorter variants, and a note for a Fit that is whole. */
export type SectionOutput = { children: AnyPart[]; variants?: AnyPart[][]; note?: string } | { absent: string };

const text = (value: string, bold = false): AnyPart => ({ name: "textLine", text: [{ text: value, bold }] });
export const bar = (title: string): AnyPart => ({ name: "sectionBar", title });

export type SectionFn = (input: PaperInput, env: SectionEnv) => SectionOutput;

export const SECTION_FUNCTIONS: Partial<Record<SectionId, SectionFn>> = {
  masthead: (input) => ({
    children: [
      {
        name: "masthead",
        title: input.haunt ? WORDS.hauntTitle : WORDS.paperTitle,
        tagline: `${input.place.name}, ${dateInWords(input.date)}`,
      },
      ...(input.haunt ? [text(countdownLine(input.date))] : []),
    ],
  }),
  moon: (input) => (input.haunt ? { children: [bar(WORDS.moonHeading), ...moonLines(input.date).map((l) => text(l))] } : { absent: WORDS.onlyHaunt }),
  sky: (input) => ({
    children: [bar(input.haunt ? WORDS.darkHeading : WORDS.skyHeading), ...skyLines(input).map((l) => text(l))],
  }),
  storyStub: (input) => ({
    children: [
      { name: "stub", title: WORDS.storyStubTitle, code: WORDS.storyStubCode, note: WORDS.storyStubNote },
      ...(input.storiesAddress !== null ? [{ name: "qrCode", data: input.storiesAddress }] : []),
    ],
    ...(input.storiesAddress === null ? { note: WORDS.noQr } : {}),
  }),
  weather: (input) =>
    input.weather === null
      ? { absent: WORDS.noData }
      : {
          children: [
            bar(weatherHeading(input.place)),
            ...weatherLines(input.weather.data, ageOf(input.weather, input.nowMs)).map((l) => text(l)),
          ],
        },
  news: (input, env) =>
    input.news === null
      ? { absent: WORDS.noData }
      : {
          children: [
            bar(WORDS.newsHeading),
            ...newsLines(input.news.data, env.context.columns, ageOf(input.news, input.nowMs)).map((l) => text(l)),
          ],
        },
  onThisDay: (input) =>
    input.news === null || input.news.data.onThisDay === null
      ? { absent: WORDS.noData }
      : { children: [text(onThisDayLine(input.news.data.onThisDay))] },
  sudoku: (input, env) => {
    const today = toImageData(drawSudoku(puzzleFor(input.date), env.context.contentWidth).bitmap);
    const yesterday = toImageData(drawSolution(puzzleFor(addDays(input.date, -1)).solution, env.context.contentWidth).bitmap);
    const image = (data: ImageData): AnyPart => ({ name: "image", image: data, alignment: "center" });
    const head = [bar(WORDS.sudokuHeading), text(dateInWords(input.date)), image(today)];
    return { children: [...head, text(WORDS.yesterdayAnswer), image(yesterday)], variants: [head] };
  },
  story: (input) => {
    const story = pickStory(input.date, input.stories, { ghostOnly: input.haunt });
    if (story === null) return { absent: input.haunt ? WORDS.noGhostStory : WORDS.noStory };
    const { head, paragraphs, credit } = storyLines(story);
    const body: AnyPart[] = [];
    paragraphs.forEach((p, i) => {
      if (i > 0) body.push({ name: "blankLine" });
      body.push(text(p));
    });
    return { children: [bar(WORDS.storyHeading), text(head[0]!, true), ...head.slice(1).map((l) => text(l)), { name: "blankLine" }, ...body, text(credit)] };
  },
  note: (input) => (input.note.trim() === "" ? { absent: WORDS.nothingTyped } : { children: [bar(WORDS.noteHeading), text(input.note.trim())] }),
  todos: (input, env) => {
    const children = todosChildren(input.todos, env.caps, env.context, input.partialCut);
    return children === null ? { absent: WORDS.nothingTyped } : { children };
  },
};
