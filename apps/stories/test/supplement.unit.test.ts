import { inkReport, layout, measureType, render, STURDY_BELOW_DOTS } from "@tickertape/core";
import { loadStories } from "@tickertape/story-library";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "../src/receipt/index.js";
import { labelOf, readingTimeOf, setSupplement, SET_TEXT, MAX_BLOCK } from "../src/receipt/supplement.js";
import type { ShownStory } from "../src/story.js";
import { P384, P512, P576 } from "./helpers/profiles.js";
import { cleanText } from "./helpers/reading-text.js";
import { makeStory } from "./helpers/stories.js";

const WIDE = { width: 576, columns: 72 };
const NARROW = { width: 384, columns: 48 };
type ImagePart = { name: string; image: { data: string; width: number; height: number } };
const long = (lines: number): string => Array.from({ length: lines * 9 }, (_, i) => `word${i % 97}`).join(" ");
const json = (story: ShownStory, paper: { width: number; columns: number }): string => JSON.stringify(setSupplement(story, paper).parts);

describe("the story supplement", () => {
  // Feature: story-supplement, Property 1: The set lines hold every word of the story
  it("Property 1: the lines hold the words in order, with a long word cut at the line end", () => {
    const story = makeStory({ text: `"Hello there," said the old man.\n\n${"x".repeat(200)} and more.\n\n${long(30)}` });
    for (const paper of [WIDE, NARROW]) {
      expect(cleanText(setSupplement(story, paper).lines.join(""))).toBe(cleanText(story.text));
    }
  });

  // Feature: story-supplement, Property 3: Every image is inside the ink limit and one-bit
  it("Property 3: every library story renders within the ink limit, in blocks of at most 600 dots", () => {
    for (const story of loadStories({ release: false }).map((s): ShownStory => ({ ...s, words: 1 }))) {
      for (const printer of [P384, P576]) {
        const built = buildReceipt(story, printer);
        if (!built.ok) throw new Error(built.message);
        const laid = layout(built.document, printer);
        if (!laid.ok) throw new Error(laid.message);
        const drawn = render(laid.page, printer);
        if (!drawn.ok) throw new Error(drawn.error.message);
        const bitmap = drawn.bitmap;
        const stride = Math.ceil(bitmap.width / 8);
        for (let top = 0; top < bitmap.height; top += MAX_BLOCK) {
          const height = Math.min(MAX_BLOCK, bitmap.height - top);
          const slice = { ...bitmap, height, data: bitmap.data.slice(top * stride, (top + height) * stride) };
          expect(inkReport(slice).withinLimit, `${story.id} at ${printer.paperWidth}, rows from ${top}`).toBe(true);
        }
      }
    }
    for (const part of setSupplement(makeStory({ text: long(300) }), WIDE).parts as ImagePart[]) {
      expect(part.image.height).toBeLessThanOrEqual(MAX_BLOCK);
    }
  });

  // Feature: story-supplement, Property 5: Pages
  it("Property 5: 80 mm paper breaks a long story into pages, 58 mm and 512 dots keep one flow", () => {
    const story = makeStory({ text: long(200) });
    expect(setSupplement(story, WIDE).pages).toBeGreaterThan(5);
    expect(setSupplement(story, NARROW).pages).toBe(1);
    expect(setSupplement(story, { width: 512, columns: 64 }).pages).toBe(1);
    expect(setSupplement(makeStory(), WIDE).pages).toBe(1);
    expect(cleanText(setSupplement(story, WIDE).lines.join(""))).toBe(cleanText(story.text));
  });

  // Feature: story-supplement, Property 6: No face below 12 dots
  it("Property 6: every size set has a cap height of at least 12 dots in its face", () => {
    for (const entry of SET_TEXT) {
      const m = measureType(entry.face, entry.smallCaps === true ? "h" : "H", { size: entry.size, ...(entry.smallCaps === true ? { smallCaps: true } : {}) });
      expect(m.ok && m.above, entry.name).toBeGreaterThanOrEqual(STURDY_BELOW_DOTS);
    }
  });

  // Feature: story-supplement, Property 7: The first letter
  it("Property 7: a dark tale has an engraved first letter, a plain story a plain one, and the words do not change", () => {
    const dark = makeStory({ mark: "dark" });
    const plain = makeStory({ mark: "neither" });
    expect(json(dark, WIDE)).not.toBe(json(plain, WIDE));
    expect(setSupplement(dark, WIDE).lines).toEqual(setSupplement(plain, WIDE).lines);
    expect(setSupplement(dark, WIDE).lines[0]!.startsWith("It was")).toBe(true);
  });

  // Feature: story-supplement, Property 8: The head
  it("Property 8: the label follows the mark, the reading time follows the shelf, translator and notice show", () => {
    expect([labelOf(makeStory({ mark: "ghost" })), labelOf(makeStory({ mark: "dark" })), labelOf(makeStory({ mark: "neither" }))]).toEqual(["Ghost Stories", "Dark Tales", "Short Stories"]);
    expect(readingTimeOf(makeStory({ shelf: 3 }))).toBe("A 3 minute read");
    const base = json(makeStory(), WIDE);
    expect(json(makeStory({ translator: "T. Translator" }), WIDE)).not.toBe(base);
    expect(json(makeStory({ status: "awaiting-review" }), WIDE)).not.toBe(base);
  });

  // Feature: story-supplement, Property 9: Same dots every time
  it("Property 9: the same story and paper give the same parts", () => {
    const story = makeStory({ text: long(40) });
    for (const paper of [WIDE, NARROW]) expect(setSupplement(story, paper)).toEqual(setSupplement(story, paper));
  });

  // Feature: story-supplement, Property 10: Missing glyphs
  it("Property 10: a macron is drawn as its plain letter and the story is not changed", () => {
    const story = makeStory({ text: "In T\u014Dky\u014D there is a slope.\n\nThe Aky\u016B road." });
    const before = JSON.stringify(story);
    const set = setSupplement(story, WIDE);
    expect(set.lines.join(" ")).toContain("Tokyo");
    expect(set.lines.join(" ")).not.toContain("?");
    expect(JSON.stringify(story)).toBe(before);
    expect(buildReceipt(story, P576).ok).toBe(true);
    expect(buildReceipt(story, P512).ok).toBe(true);
  });
});
