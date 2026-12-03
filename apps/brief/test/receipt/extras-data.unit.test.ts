import { describe, expect, it } from "vitest";
import { CARDS } from "../../src/receipt/extras/cards.js";
import { RIDDLES } from "../../src/receipt/extras/riddles.js";

/** Lower-case words only, so punctuation and spacing do not count as a change. */
function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[a-z]+/g) ?? [];
}

/** True when every word of `short` appears in `full`, in the same order. */
function isSubsequence(short: string[], full: string[]): boolean {
  let at = 0;
  for (const word of full) {
    if (at < short.length && short[at] === word) at += 1;
  }
  return at === short.length;
}

describe("riddle and card data", () => {
  // Feature: riddle-card-data, Property 1: counts
  it("has 30 riddles and 22 cards", () => {
    expect(RIDDLES).toHaveLength(30);
    expect(CARDS).toHaveLength(22);
  });

  // Feature: riddle-card-data, Property 2: every record names its source
  it("gives every record a book, a year before 1931, a page and a link", () => {
    for (const r of [...RIDDLES, ...CARDS]) {
      expect(r.book.length, r.id).toBeGreaterThan(0);
      expect(r.edition.length, r.id).toBeGreaterThan(0);
      expect(r.year, r.id).toBeLessThan(1931);
      expect(r.year, r.id).toBeGreaterThan(1800);
      expect(Number.isInteger(r.page) && r.page > 0, r.id).toBe(true);
      expect(r.link, r.id).toMatch(/^https:\/\/(archive\.org|en\.wikisource\.org|www\.gutenberg\.org)\//);
    }
    for (const r of RIDDLES) {
      expect(r.answerLink, r.id).toMatch(/^https:\/\/archive\.org\//);
      expect(r.answerPage.length, r.id).toBeGreaterThan(0);
    }
  });

  // Feature: riddle-card-data, Property 3: riddles and answers are present and short
  it("has a non-empty riddle and answer that fit about 30 words (at most 35)", () => {
    for (const r of RIDDLES) {
      expect(r.text.trim().length, r.id).toBeGreaterThan(0);
      expect(r.answer.trim().length, r.id).toBeGreaterThan(0);
      expect(r.text.split("\n").length, r.id).toBeLessThanOrEqual(4);
      expect(wordsOf(r.text).length, r.id).toBeLessThanOrEqual(35);
      expect(wordsOf(r.text).length + wordsOf(r.answer).length, r.id).toBeLessThanOrEqual(40);
    }
  });

  // Feature: riddle-card-data, Property 4: a shortened meaning only cuts words out
  it("keeps each shortened meaning as an in-order subsequence of its full passage", () => {
    for (const c of CARDS) {
      const short = wordsOf(c.shortened);
      expect(short.length, c.id).toBeGreaterThan(0);
      expect(short.length, c.id).toBeLessThanOrEqual(25);
      expect(isSubsequence(short, wordsOf(c.fullPassage)), c.id).toBe(true);
    }
  });

  // Feature: riddle-card-data, Property 4: the subsequence check can fail
  it("rejects a shortened meaning that adds or reorders a word", () => {
    const full = wordsOf("Skill, diplomacy, address, subtlety; sickness, pain.");
    expect(isSubsequence(wordsOf("Skill, subtlety."), full)).toBe(true);
    expect(isSubsequence(wordsOf("Skill, grace, subtlety."), full)).toBe(false);
    expect(isSubsequence(wordsOf("Subtlety, skill."), full)).toBe(false);
  });

  // Feature: riddle-card-data, Property 5: ids are unique
  it("has no duplicate ids, riddle texts or card numbers", () => {
    const ids = [...RIDDLES, ...CARDS].map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(RIDDLES.map((r) => r.text)).size).toBe(30);
    expect(CARDS.map((c) => c.number).sort((a, b) => a - b)).toEqual(Array.from({ length: 22 }, (_, i) => i));
  });
});
