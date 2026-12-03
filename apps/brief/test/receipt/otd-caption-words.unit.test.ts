// Spec fix-otd-caption-words: caption words from the feed never print in the "On this day" line.
import { PROFILE_58MM, PROFILE_80MM } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { parseNews } from "../../src/receipt/news.js";
import { NOW_MS, baseInput } from "../support.js";

const feed = (items: { text: string; year: number }[]): unknown => ({ news: [{ story: "A headline about the weather." }], onthisday: items });

describe("On this day, caption words", () => {
  // Spec fix-otd-caption-words, Property 1. Checks Requirements 1 and 3.
  it("Property 1: the parsed text has no caption words and keeps every other word", () => {
    const cases: [string, string][] = [
      ["Soldiers (pictured) raise a flag over the island.", "Soldiers raise a flag over the island."],
      ["The <a>team</a> (pictured left) wins the cup, (born 1950).", "The team wins the cup, (born 1950)."],
      ["Ana (left) and Bo (right) meet in Rome.", "Ana and Bo meet in Rome."],
      ["The Left Party turned right.", "The Left Party turned right."],
    ];
    for (const [text, expected] of cases) {
      const parsed = parseNews(feed([{ text, year: 1945 }]));
      expect(parsed.ok).toBe(true);
      if (parsed.ok) expect(parsed.day.onThisDay, text).toEqual({ year: 1945, text: expected });
    }
  });

  it("Property 1: an entry that is only caption words is skipped for the next one", () => {
    const parsed = parseNews(feed([{ text: "(pictured)", year: 1900 }, { text: "A bridge opens.", year: 1901 }]));
    expect(parsed.ok && parsed.day.onThisDay).toEqual({ year: 1901, text: "A bridge opens." });
  });

  // Spec fix-otd-caption-words, Property 2. Checks Requirement 2.
  it("Property 2: a paper built from text saved before the fix prints no caption words, at both widths", () => {
    const news = { headlines: ["A headline about the weather."], onThisDay: { year: 1945, text: "Soldiers (pictured) raise a flag over the island." } };
    for (const profile of [PROFILE_80MM, PROFILE_58MM]) {
      const paper = buildPaper(baseInput({ news: { data: news, fetchedAtMs: NOW_MS }, budgetCm: 35 }), profile, realKit, detectCapabilities(realKit, profile));
      expect(paper.ok).toBe(true);
      if (!paper.ok) continue;
      expect(paper.text).toMatch(/raise a flag/i);
      expect(paper.text).not.toMatch(/pictured/i);
    }
  });
});
