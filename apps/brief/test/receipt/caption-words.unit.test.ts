// Spec fix-caption-words: caption words from the feed never print in the news.
import { PROFILE_58MM, PROFILE_80MM } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { parseNews, plainText, stripCaptionWords } from "../../src/receipt/news.js";
import { NOW_MS, baseInput } from "../support.js";

// Sentences written the way Wikipedia's "In the news" writes them.
const CASES: [string, string][] = [
  ["Lewis Hamilton (pictured) wins the Formula One championship.", "Lewis Hamilton wins the Formula One championship."],
  ["A fire at a nightclub in Kočani (pictured), North Macedonia, kills 59 people.", "A fire at a nightclub in Kočani, North Macedonia, kills 59 people."],
  ["Prime Minister Anthony Albanese (pictured left) meets President Joko Widodo (pictured right) in Jakarta.", "Prime Minister Anthony Albanese meets President Joko Widodo in Jakarta."],
  ["Winners Ana (left) and Bo (right) share the prize.", "Winners Ana and Bo share the prize."],
  ["The leaders (pictured centre) sign the treaty.", "The leaders sign the treaty."],
  ["The team (pictured, second from left) lifts the cup.", "The team lifts the cup."],
  ["Rescuers (pictured in Kyiv) pull survivors from the rubble.", "Rescuers pull survivors from the rubble."],
  ["Floods in pictured Valencia leave 200 people dead.", "Floods Valencia leave 200 people dead."],
  ["The Left Party turned right at the vote (born 1950).", "The Left Party turned right at the vote (born 1950)."],
  ["The storm hit the coast (pictured).", "The storm hit the coast."],
  ["The storm (pictured), which began on Monday, ended.", "The storm, which began on Monday, ended."],
];

describe("stripCaptionWords", () => {
  it("removes caption words from feed-like sentences and changes no other word", () => {
    for (const [input, expected] of CASES) expect(stripCaptionWords(input), input).toBe(expected);
  });

  it("is idempotent, and its output is still plain text", () => {
    for (const [input] of CASES) {
      const once = stripCaptionWords(input);
      expect(stripCaptionWords(once)).toBe(once);
      expect(plainText(once)).toBe(once);
    }
  });

  it("leaves a sentence with no caption words as it was", () => {
    for (const text of ["British actor Sir Michael Caine dies at the age of 93.", "Left and right are words (in brackets)."]) {
      expect(stripCaptionWords(text)).toBe(text);
    }
  });
});

describe("parseNews and the paper", () => {
  const feed = { news: CASES.slice(0, 3).map(([story]) => ({ story: `<a href="x">${story.replace(" (", "</a> (")}` })) };

  it("reads headlines without caption words", () => {
    const parsed = parseNews(feed);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    for (const h of parsed.day.headlines) expect(h).not.toMatch(/pictured|\((left|right)\)/i);
  });

  it("prints a paper with no caption words, even from news saved before the fix, at both widths", () => {
    const saved = { headlines: CASES.slice(0, 3).map(([story]) => story), onThisDay: null };
    for (const profile of [PROFILE_80MM, PROFILE_58MM]) {
      const paper = buildPaper(baseInput({ news: { data: saved, fetchedAtMs: NOW_MS }, budgetCm: 35 }), profile, realKit, detectCapabilities(realKit, profile));
      expect(paper.ok).toBe(true);
      if (paper.ok) expect(paper.text).not.toMatch(/pictured/i);
    }
  });
});
