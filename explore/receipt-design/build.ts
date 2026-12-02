// Builds the mockups: today's Morning Paper (London, 2 December 2026) and one ghost story, each as the current
// receipt plus three versions, at 80 mm (576 dots) and 58 mm (384 dots). Run: pnpm exec node --import ./kit/core/scripts/register.mjs explore/receipt-design/build.ts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PROFILE_58MM, PROFILE_80MM, contextFor, layout, render } from "../../kit/core/src/index.js";
import { realKit } from "../../apps/brief/src/kit.js";
import { buildPaper } from "../../apps/brief/src/receipt/build.js";
import { CITIES } from "../../apps/brief/src/receipt/cities.js";
import { dateInWords } from "../../apps/brief/src/receipt/date.js";
import { moonPhase } from "../../apps/brief/src/receipt/moon.js";
import { newsLines, onThisDayLine, parseNews, shortenHeadline } from "../../apps/brief/src/receipt/news.js";
import { formatDuration, formatLocalTime, sunTimes } from "../../apps/brief/src/receipt/sun.js";
import { puzzleFor } from "../../apps/brief/src/receipt/sudoku.js";
import { drawSolution, drawSudoku } from "../../apps/brief/src/receipt/sudoku-image.js";
import { pickStory, storyLines } from "../../apps/brief/src/receipt/story.js";
import { todosChildren } from "../../apps/brief/src/receipt/todos.js";
import { weatherWords, parseWeather } from "../../apps/brief/src/receipt/weather.js";
import { WORDS } from "../../apps/brief/src/receipt/words.js";
import { addDays } from "../../apps/brief/src/receipt/date.js";
import { FAKE_STORIES } from "../../apps/brief/test/fakes/stories.js";
import { buildReceipt } from "../../apps/stories/src/receipt/index.js";
import { chunkParagraph, paragraphsOf, splitFirstParagraph } from "../../apps/stories/src/receipt/paragraphs.js";
import { bylineOf, creditOf, stubOf, taglineOf } from "../../apps/stories/src/receipt/format.js";
import { countWords, loadStories } from "../../story-library/src/index.js";
import * as art from "./art.js";
import { writePictures } from "./pictures.js";
import {
  HERE,
  SMALL_H,
  SMALL_W,
  SPLEEN,
  canvas,
  composeDocument,
  copyInto,
  displayFace,
  drawBdf,
  drawSmall,
  gap,
  img,
  mk,
  paper,
  savePng,
  stack,
  textWidth,
  worstWindow,
  wrapWords,
  type Bmp,
  type Paper,
} from "./lib.js";
import { bodyFace } from "../../kit/core/src/raster/fonts/faces.js";
import { PLAIN, drawText } from "../../kit/core/src/raster/text.js";

type AnyPart = Record<string, unknown>;
const DATE = "2026-12-02";
const place = CITIES[0]!;
const NOW_MS = Date.UTC(2026, 11, 1, 9, 0);
const TODOS = [WORDS.exampleTodoOne, WORDS.exampleTodoTwo];
const CAPS = { bigStub: true, tearCut: true, partialCut: false };

// ---- fixtures (no network) --------------------------------------------------------------------------

const fixture = (name: string): unknown => JSON.parse(readFileSync(join(HERE, "../../apps/brief/test/fixtures", name), "utf8"));
const weatherParsed = parseWeather(fixture("open-meteo-london-2026-12-01.json"), "2026-12-01");
const newsParsed = parseNews(fixture("wikipedia-featured-2026-12-01.json"));
if (!weatherParsed.ok || !newsParsed.ok) throw new Error("fixtures did not parse");
const weather = weatherParsed.day;
const news = newsParsed.day;
const whole = (n: number): string => String(Math.round(n) === 0 ? 0 : Math.round(n));
const sun = sunTimes(DATE, place.lat, place.lon);
if (sun.kind !== "day") throw new Error("expected a day");
const riseMin = Math.round(sun.sunriseMs / 60000);
const setMin = Math.round(sun.sunsetMs / 60000);
const RISE = formatLocalTime(riseMin * 60000, place.timeZone);
const SET = formatLocalTime(setMin * 60000, place.timeZone);
const DAYLIGHT = formatDuration(setMin - riseMin);
const moon = moonPhase(DATE);
const oneMinute = pickStory(DATE, FAKE_STORIES, { ghostOnly: false })!;
const minuteStory = storyLines(oneMinute);
const WEATHER_WORD = weatherWords(weather.code);

const hearn = loadStories({ release: false }).find((s) => s.id === "hearn-jiu-roku-zakura")!;
const shown = { ...hearn, words: countWords(hearn.text) };

// ---- small helpers ----------------------------------------------------------------------------------

const text = (value: string, bold = false, extra: AnyPart = {}): AnyPart => ({ name: "textLine", text: [{ text: value, bold }], ...extra });
const big = (value: string, bold = true): AnyPart => text(value, bold, { size: 2 });
const bar = (title: string): AnyPart => ({ name: "sectionBar", title });
const SCRATCH_CTX = (p: Paper) => {
  const c = contextFor(p.printer);
  if (!c.ok) throw new Error("context");
  return c.context;
};

function headlineTable(n: number, headline: string, bold = true): AnyPart {
  return {
    name: "table",
    columns: [
      { priority: 90, minWidth: 1 },
      { priority: 100, minWidth: 1 },
    ],
    rows: [[[{ text: String(n), bold }], [{ text: headline, bold: false }]]],
  };
}
const otdParts = (): AnyPart => ({
  name: "textLine",
  text: [
    { text: `On this day in ${news.onThisDay!.year}: `, bold: true },
    { text: news.onThisDay!.text, bold: false },
  ],
});

/** The credits, in the kit's small face, wrapped to the width and set in one block. */
function smallBlock(width: number, lines: readonly string[]): Bmp {
  const cols = Math.floor(width / SMALL_W);
  const wrapped = lines.flatMap((l) => wrapWords(l, cols));
  const b = mk(width, wrapped.length * (SMALL_H + 3));
  wrapped.forEach((l, i) => drawSmall(b, 0, i * (SMALL_H + 3), l));
  return b;
}
const paperCredits = [
  "Weather data by Open-Meteo.com, CC BY 4.0. Forecast.",
  "News from Wikipedia, CC BY-SA 4.0. Headlines are shortened.",
  "Sunrise, sunset and moon are worked out on this device.",
  `Story: ${minuteStory.credit}`,
];
const bodyText = (b: Bmp, x: number, y: number, t: string): void => {
  drawText(b, bodyFace, x, y, t, PLAIN);
};

const sudokuParts = (p: Paper, heading: AnyPart): AnyPart[] => [
  heading,
  text(dateInWords(DATE)),
  img(drawSudoku(puzzleFor(DATE), p.contentWidth).bitmap),
  text(WORDS.yesterdayAnswer),
  img(drawSolution(puzzleFor(addDays(DATE, -1)).solution, p.contentWidth).bitmap),
];
const footParts = (p: Paper): AnyPart[] => [
  { name: "stub", title: WORDS.storyStubTitle, code: WORDS.storyStubCode, note: WORDS.storyStubNote },
  { name: "qrCode", data: "https://example.org/tickertape/stories/" },
  ...todosChildren(TODOS, CAPS, SCRATCH_CTX(p), false),
];
const paragraphs = minuteStory.paragraphs;

// ---- Morning Paper, version 1: Clear Page (kit features only, plus white space) ------------------------

function paperClear(p: Paper): AnyPart[] {
  const section = (title: string, children: AnyPart[]): AnyPart[] => [gap(28), bar(title), gap(10), ...children];
  return [
    gap(10),
    { name: "masthead", title: WORDS.paperTitle, tagline: `${place.name}, ${dateInWords(DATE)}` },
    ...section(`Weather in ${place.name}`, [
      big(WEATHER_WORD),
      gap(6),
      big(`High ${whole(weather.highC)} C`),
      big(`Low ${whole(weather.lowC)} C`),
      gap(12),
      { name: "barChart", title: "Rain and wind", items: [{ label: "Rain %", value: Math.round(weather.rainPercent) }, { label: "Wind km/h", value: Math.round(weather.windKmh) }] },
    ]),
    ...section(WORDS.newsHeading, [
      ...news.headlines.flatMap((h, i) => [headlineTable(i + 1, shortenHeadline(h, SCRATCH_CTX(p).columns - 2)), gap(10)]),
      otdParts(),
    ]),
    ...section(WORDS.skyHeading, [big(`Sunrise ${RISE}`), big(`Sunset ${SET}`), gap(6), text(`Daylight ${DAYLIGHT}`)]),
    gap(28),
    ...sudokuParts(p, bar(WORDS.sudokuHeading)),
    gap(28),
    bar(WORDS.storyHeading),
    gap(10),
    text(minuteStory.head[0]!, true),
    ...minuteStory.head.slice(1).map((l) => text(l)),
    gap(12),
    ...paragraphs.flatMap((t, i) => (i === 0 ? [text(t)] : [gap(12), text(t)])),
    gap(28),
    img(smallBlock(p.contentWidth, paperCredits), "left"),
    gap(16),
    ...footParts(p),
    { name: "cut" },
  ];
}

// ---- Morning Paper, version 2: Picture Book --------------------------------------------------------------

function moonPanel(p: Paper): Bmp {
  const m = art.moonDisc(moon.ageDays, 100);
  const cols = Math.floor((p.contentWidth - m.width - 16) / 12);
  const lines = [...wrapWords(moon.phase, cols), ...wrapWords(`${moon.litPercent} percent lit`, cols)];
  const b = mk(p.contentWidth, m.height);
  const startX = Math.floor((p.contentWidth - (m.width + 16 + Math.max(...lines.map((l) => l.length)) * 12)) / 2);
  copyInto(b, m, startX, 0);
  lines.forEach((l, i) => bodyText(b, startX + m.width + 16, Math.floor(m.height / 2) - lines.length * 12 + i * 24 + 6, l));
  return b;
}
function paperPictures(p: Paper): AnyPart[] {
  const W = p.contentWidth;
  const section = (title: string, children: AnyPart[]): AnyPart[] => [gap(24), img(art.tabHeading(W, title), "left"), gap(12), ...children];
  return [
    gap(6),
    img(art.bunting(W)),
    { name: "masthead", title: WORDS.paperTitle, tagline: `${place.name}, ${dateInWords(DATE)}` },
    ...section(`Weather in ${place.name}`, [
      img(art.drizzleCloud()),
      gap(8),
      big(`High ${whole(weather.highC)} C`),
      big(`Low ${whole(weather.lowC)} C`),
      big(`Rain ${whole(weather.rainPercent)}%`),
      big(`Wind ${whole(weather.windKmh)} km/h`),
    ]),
    ...section(WORDS.newsHeading, [
      ...news.headlines.flatMap((h, i) => [headlineTable(i + 1, shortenHeadline(h, SCRATCH_CTX(p).columns - 2)), gap(6), img(art.diamondRule(W)), gap(6)]),
      otdParts(),
    ]),
    ...section(WORDS.skyHeading, [img(art.sunArc(W, RISE, SET, DAYLIGHT)), gap(16), img(moonPanel(p))]),
    gap(24),
    ...sudokuParts(p, img(art.tabHeading(W, WORDS.sudokuHeading), "left")),
    gap(24),
    img(art.tabHeading(W, WORDS.storyHeading), "left"),
    gap(12),
    img(art.ghost()),
    gap(6),
    text(minuteStory.head[0]!, true),
    ...minuteStory.head.slice(1).map((l) => text(l)),
    gap(10),
    ...paragraphs.flatMap((t, i) => (i === 0 ? [text(t)] : [gap(12), text(t)])),
    gap(10),
    img(art.ghostRule(W)),
    gap(18),
    img(smallBlock(W, paperCredits), "left"),
    gap(14),
    img(art.scallop(W)),
    gap(8),
    ...footParts(p),
    { name: "cut" },
  ];
}

// ---- Morning Paper, version 3: Black Letter (new type) ------------------------------------------------------

/** A block of big figures with a small caps label under each, side by side and centred. */
function figures(width: number, items: { value: string; unit?: string; label: string }[]): Bmp {
  const blocks = items.map((it) => {
    const vw = textWidth(SPLEEN.s32, it.value);
    const uw = it.unit === undefined ? 0 : textWidth(SPLEEN.s16, it.unit) + 4;
    const w = Math.max(vw + uw, it.label.length * SMALL_W);
    const b = mk(w, 52 + 4 + SMALL_H + 2);
    // Spleen 32 by 64 has 12 empty rows under the baseline, so it is drawn up by 8.
    drawBdf(b, SPLEEN.s32, Math.floor((w - vw - uw) / 2), -8, it.value, 1);
    if (it.unit !== undefined) drawBdf(b, SPLEEN.s16, Math.floor((w - vw - uw) / 2) + vw + 4, 0, it.unit);
    drawSmall(b, Math.floor((w - it.label.length * SMALL_W) / 2), 52 + 6, it.label);
    return b;
  });
  const total = blocks.reduce((s, b) => s + b.width, 0);
  const space = Math.min(48, Math.floor((width - total) / Math.max(1, blocks.length - 1)));
  const used = total + space * (blocks.length - 1);
  const out = mk(width, blocks[0]!.height);
  let x = Math.floor((width - used) / 2);
  for (const b of blocks) {
    copyInto(out, b, x, 0);
    x += b.width + space;
  }
  return out;
}
const lines16 = (width: number, lines: string[], align: "left" | "center" = "left"): Bmp => {
  const b = mk(width, lines.length * 36);
  lines.forEach((l, i) => drawBdf(b, SPLEEN.s16, align === "center" ? Math.floor((width - textWidth(SPLEEN.s16, l)) / 2) : 0, i * 36, l));
  return b;
};
function paperDisplay(p: Paper): AnyPart[] {
  const W = p.contentWidth;
  const key = p.width === 576 ? "80" : "58";
  const tag = `${place.name}, ${dateInWords(DATE)}`;
  const tagFont = textWidth(SPLEEN.s16, tag) <= W ? SPLEEN.s16 : SPLEEN.s12;
  const tagLines = textWidth(tagFont, tag) <= W ? [tag] : [place.name, dateInWords(DATE)];
  const tagBmp = canvas(W, tagLines.length * (tagFont.h + 4), (b) =>
    tagLines.forEach((l, i) => drawBdf(b, tagFont, Math.floor((W - textWidth(tagFont, l)) / 2), i * (tagFont.h + 4), l)),
  );
  const section = (title: string, children: AnyPart[]): AnyPart[] => [gap(30), img(art.bigHeading(W, title), "left"), gap(14), ...children];
  const leadCols = Math.floor(W / 16);
  const lead = shortenHeadline(news.headlines[0]!, leadCols * 3 - 2);
  return [
    gap(8),
    img(displayFace(`masthead-${key}`)),
    gap(8),
    img(tagBmp),
    gap(8),
    img(art.doubleRule(W)),
    ...section(`Weather in ${place.name}`, [
      img(lines16(W, [WEATHER_WORD], "center")),
      gap(8),
      img(figures(W, [
        { value: whole(weather.highC), unit: "C", label: "HIGH" },
        { value: whole(weather.lowC), unit: "C", label: "LOW" },
      ])),
      gap(14),
      img(figures(W, [
        { value: `${whole(weather.rainPercent)}`, unit: "%", label: "RAIN" },
        { value: whole(weather.windKmh), unit: "km/h", label: "WIND" },
      ])),
    ]),
    ...section(WORDS.newsHeading, [
      img(lines16(W, wrapWords(lead, leadCols))),
      gap(10),
      ...news.headlines.slice(1).flatMap((h, i) => [headlineTable(i + 2, shortenHeadline(h, SCRATCH_CTX(p).columns - 2)), gap(8)]),
      otdParts(),
    ]),
    ...section(WORDS.skyHeading, [
      img(figures(W, [
        { value: RISE, label: "SUNRISE" },
        { value: SET, label: "SUNSET" },
      ])),
      gap(10),
      img(lines16(W, [`Daylight ${DAYLIGHT}`], "center")),
    ]),
    gap(30),
    ...sudokuParts(p, img(art.bigHeading(W, WORDS.sudokuHeading), "left")),
    gap(30),
    img(art.bigHeading(W, WORDS.storyHeading), "left"),
    gap(14),
    img(lines16(W, wrapWords(minuteStory.head[0]!, Math.floor(W / 16)))),
    ...minuteStory.head.slice(1).map((l) => text(l)),
    gap(10),
    ...paragraphs.flatMap((t, i) => (i === 0 ? [text(t)] : [gap(12), text(t)])),
    gap(24),
    img(art.doubleRule(W)),
    gap(10),
    img(smallBlock(W, paperCredits), "left"),
    gap(14),
    ...footParts(p),
    { name: "cut" },
  ];
}

// ---- Story, version 1: Clear Page ------------------------------------------------------------------------------

function storyBody(story: typeof shown, p: Paper, opts: { firstIsDropCap: boolean; between?: (index: number) => AnyPart[] }): AnyPart[] {
  const [epigraph, ...rest] = paragraphsOf(story.text);
  const out: AnyPart[] = [];
  if (epigraph !== undefined) out.push(text(epigraph, false, { indent: 2 }), gap(18));
  rest.forEach((para, i) => {
    if (i === 0 && opts.firstIsDropCap) {
      const split = splitFirstParagraph(para, 600);
      out.push({ name: "dropCap", text: split.cap });
      if (split.rest !== "") out.push(...chunkParagraph(split.rest, 1800).map((t) => text(t)));
    } else {
      out.push(gap(14), ...chunkParagraph(para, 1800).map((t) => text(t)));
    }
    if (opts.between !== undefined) out.push(...opts.between(i));
  });
  return out;
}
const storyFoot = (p: Paper): AnyPart[] => [
  img(smallBlock(p.contentWidth, [creditOf(shown), `Source: Project Gutenberg ebook 1210.`]), "left"),
  gap(14),
  { name: "stub", ...stubOf(shown) },
  { name: "cut" },
];
function storyClear(p: Paper): AnyPart[] {
  const fits = shown.title.length * 24 <= p.contentWidth;
  return [
    gap(10),
    { name: "masthead", title: "Tickertape", tagline: taglineOf(shown) },
    gap(14),
    fits ? big(shown.title) : text(shown.title, true),
    gap(6),
    text(bylineOf(shown)),
    gap(18),
    { name: "ornament", length: "short" },
    gap(24),
    ...storyBody(shown, p, { firstIsDropCap: true }),
    gap(28),
    { name: "ornament", length: "full" },
    gap(14),
    ...storyFoot(p),
  ];
}

// ---- Story, version 2: Picture Book -----------------------------------------------------------------------------

function storyPictures(p: Paper): AnyPart[] {
  const W = p.contentWidth;
  const fits = shown.title.length * 24 <= W;
  return [
    gap(8),
    img(art.bunting(W)),
    { name: "masthead", title: "Tickertape", tagline: taglineOf(shown) },
    gap(6),
    img(art.cherryTree()),
    gap(10),
    fits ? big(shown.title) : text(shown.title, true),
    gap(6),
    text(bylineOf(shown)),
    gap(12),
    img(art.diamondRule(W)),
    gap(18),
    ...storyBody(shown, p, { firstIsDropCap: true, between: (i) => (i === 2 || i === 5 ? [gap(12), img(art.diamondRule(W)), gap(0)] : []) }),
    gap(20),
    img(art.ghostRule(W)),
    gap(10),
    img(art.scallop(W)),
    gap(14),
    ...storyFoot(p),
  ];
}

// ---- Story, version 3: Black Letter ---------------------------------------------------------------------------

/** The first English paragraph with a 32 by 64 initial and three lines of body text beside it. */
function dropCapBlock(para: string, W: number): { block: Bmp; rest: string } {
  const initial = Array.from(para)[0]!;
  const tail = Array.from(para).slice(1).join("");
  const cols = Math.floor((W - 40) / 12);
  const lines = wrapWords(tail, cols).slice(0, 3);
  const consumed = lines.join(" ").length;
  const rest = tail.slice(consumed + 1);
  const b = mk(W, 72);
  drawBdf(b, SPLEEN.s32, 0, -6, initial);
  lines.forEach((l, i) => bodyText(b, 38, i * 24, l));
  return { block: b, rest };
}
function storyDisplay(p: Paper): AnyPart[] {
  const W = p.contentWidth;
  const key = p.width === 576 ? "80" : "58";
  const [epigraph, first, ...later] = paragraphsOf(shown.text);
  const dc = dropCapBlock(first!, W);
  const byline = bylineOf(shown);
  const bylineFont = textWidth(SPLEEN.s16, byline) <= W ? SPLEEN.s16 : SPLEEN.s12;
  return [
    gap(8),
    img(displayFace(`tickertape-${key}`)),
    gap(6),
    img(canvas(W, 24, (b) => drawSmall(b, Math.floor((W - taglineOf(shown).length * SMALL_W) / 2), 3, taglineOf(shown).toUpperCase()))),
    gap(8),
    img(art.doubleRule(W)),
    gap(22),
    img(displayFace(`title-${key}`)),
    gap(12),
    img(canvas(W, bylineFont.h, (b) => drawBdf(b, bylineFont, Math.floor((W - textWidth(bylineFont, byline)) / 2), 0, byline))),
    gap(18),
    img(art.doubleRule(W)),
    gap(20),
    img(lines16(W, wrapWords(epigraph!, Math.floor(W / 16)), "center")),
    gap(22),
    img(dc.block),
    ...(dc.rest === "" ? [] : chunkParagraph(dc.rest, 1800).map((t) => text(t))),
    ...later.flatMap((para) => [gap(14), ...chunkParagraph(para, 1800).map((t) => text(t))]),
    gap(26),
    img(art.doubleRule(W)),
    gap(12),
    ...storyFoot(p),
  ];
}

// ---- the "before" receipts: the apps' own code ----------------------------------------------------------------------

function beforePaper(device: typeof PROFILE_80MM): { bitmap: Bmp; lengthCm: number } {
  const input = {
    date: DATE,
    haunt: false,
    note: "",
    partialCut: false,
    place,
    todos: TODOS,
    weather: { data: weather, fetchedAtMs: NOW_MS },
    news: { data: news, fetchedAtMs: NOW_MS },
    stories: FAKE_STORIES,
    storiesAddress: "https://example.org/tickertape/stories/",
    budgetCm: 90,
    nowMs: NOW_MS,
  };
  const built = buildPaper(input, device, realKit, CAPS);
  if (!built.ok) throw new Error(built.message);
  const drawn = render(built.page, device.printer);
  if (!drawn.ok) throw new Error(drawn.error.message);
  return { bitmap: drawn.bitmap, lengthCm: built.lengthCm };
}
function beforeStory(device: typeof PROFILE_80MM): { bitmap: Bmp; lengthCm: number } {
  const made = buildReceipt(shown as never, device.printer);
  if (!made.ok) throw new Error(made.message);
  const laid = layout(made.document, device.printer);
  if (!laid.ok) throw new Error(laid.message);
  const drawn = render(laid.page, device.printer);
  if (!drawn.ok) throw new Error(drawn.error.message);
  return { bitmap: drawn.bitmap, lengthCm: laid.page.totalLengthMm / 10 };
}

// ---- run ----------------------------------------------------------------------------------------------------------

interface Result {
  subject: "paper" | "story";
  width: 80 | 58;
  id: string;
  file: string;
  lengthCm: number;
  worst: number;
  x: number;
  y: number;
}
const results: Result[] = [];
const record = (subject: "paper" | "story", width: 80 | 58, id: string, bitmap: Bmp, lengthCm: number): void => {
  const file = `${subject}-${width}-${id}.png`;
  savePng(file, bitmap);
  const w = worstWindow(bitmap);
  results.push({ subject, width, id, file, lengthCm: Math.round(lengthCm * 10) / 10, worst: w.worst, x: w.x, y: w.y });
  console.log(file, `${(bitmap.height / 80).toFixed(1)} cm`, `worst window ${(w.worst * 100).toFixed(1)}%`);
};

for (const [width, device] of [[80, PROFILE_80MM], [58, PROFILE_58MM]] as const) {
  const p = paper(width === 80 ? 576 : 384);
  const bp = beforePaper(device);
  record("paper", width, "before", bp.bitmap, bp.lengthCm);
  const bs = beforeStory(device);
  record("story", width, "before", bs.bitmap, bs.lengthCm);
  const versions: [string, string, (p: Paper) => AnyPart[]][] = [
    ["paper", "clear", paperClear],
    ["paper", "picture", paperPictures],
    ["paper", "display", paperDisplay],
    ["story", "clear", storyClear],
    ["story", "picture", storyPictures],
    ["story", "display", storyDisplay],
  ];
  for (const [subject, id, make] of versions) {
    const done = composeDocument(make(p), p);
    record(subject as "paper" | "story", width, id, done.bitmap, done.page.totalLengthMm / 10);
  }
}

const pics = writePictures().map(({ entry, worst }) => ({ file: entry.file, title: entry.title, note: entry.note, worst, w: entry.bitmap.width, h: entry.bitmap.height }));
writeFileSync(join(HERE, "output", "results.json"), JSON.stringify({ results, pics, moon: { phase: moon.phase, lit: moon.litPercent }, rise: RISE, set: SET, daylight: DAYLIGHT }, null, 2));
console.log("done");
