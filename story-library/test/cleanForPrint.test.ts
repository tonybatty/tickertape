// Feature: fix-clean-print-text, Property 1: Printed story text carries no source marks
import { bodyFont } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { STORIES } from "../src/data/index.js";
import { cleanForPrint } from "../src/printText.js";
import { unprintableCharacters } from "../src/printable.js";

const lines = (text: string): string[] => text.split("\n");

describe("cleanForPrint", () => {
  it("takes the underscores off emphasised words", () => {
    expect(cleanForPrint("the _soba_-seller and the _Cloches de Corneville_.")).toBe("the soba-seller and the Cloches de Corneville.");
    expect(cleanForPrint("the valley of the _Shadow._\u2014_Psalm of David_.")).toBe("the valley of the Shadow.\u2014Psalm of David.");
  });

  it("takes out footnote numbers and note marks", () => {
    expect(cleanForPrint("\u201CO-joch\u016B,\u201D[1] he said.")).toBe("\u201CO-joch\u016B,\u201D he said.");
    expect(cleanForPrint("the Hour of the Rat.[12] Then")).toBe("the Hour of the Rat. Then");
    expect(cleanForPrint("a word[*] and another[\u2020] here")).toBe("a word and another here");
  });

  it("sets a double dash as one dash, and drops a dash that follows a comma, semicolon or colon", () => {
    expect(cleanForPrint("what a strange feeling it is--and we have")).toBe("what a strange feeling it is\u2014and we have");
    expect(cleanForPrint("Kii-no-kuni-zaka,\u2014which means")).toBe("Kii-no-kuni-zaka, which means");
    expect(cleanForPrint("Nagaraya;\u2014and then")).toBe("Nagaraya; and then");
    expect(cleanForPrint("a\u2014\u2014b")).toBe("a\u2014b");
  });

  it("closes double spaces and leaves no line that starts with a space", () => {
    expect(cleanForPrint("One.  Two.   Three.")).toBe("One. Two. Three.");
    expect(cleanForPrint("  First.\n\n   Second.  ")).toBe("First.\n\nSecond.");
  });

  it("keeps the paragraph breaks", () => {
    expect(cleanForPrint("A.\n\nB.\n\nC.")).toBe("A.\n\nB.\n\nC.");
  });

  it("changes nothing in clean text", () => {
    const clean = "\u201CMy aunt will be down presently,\u201D said the young lady.\n\nHe\u2019s here \u2014 almost.";
    expect(cleanForPrint(clean)).toBe(clean);
  });

  it("is idempotent, and leaves no mark, double space or leading space, for any text", () => {
    const piece = fc.constantFrom("word", "_em_", "[1]", "[*]", "--", "\u2014", ",\u2014", ";\u2014", "  ", " ", "\n\n", "\n", "a-b", "\u201Cq\u201D", "\u2020");
    fc.assert(
      fc.property(fc.array(piece, { maxLength: 40 }).map((p) => p.join("")), (text) => {
        const once = cleanForPrint(text);
        expect(cleanForPrint(once)).toBe(once);
        expect(once).not.toMatch(/_|\[\d+\]|\[[*\u2020\u2021\u00A7]\]|--| {2}/);
        for (const line of lines(once)) expect(line.startsWith(" ")).toBe(false);
      }),
      { numRuns: 200 },
    );
  });
});

describe("the stored stories, cleaned for print", () => {
  const stories = STORIES;
  it("has stories to check", () => {
    expect(stories.length).toBeGreaterThan(0);
  });

  it("carries no mark, double space or leading space, and keeps every word", () => {
    for (const story of stories) {
      const clean = cleanForPrint(story.text);
      expect(clean, story.id).not.toMatch(/_|\[\d+\]|--| {2}|[,;:]\u2014/);
      for (const line of lines(clean)) expect(line.startsWith(" "), story.id).toBe(false);
      // The words are the same: only marks go.
      const words = (t: string): string[] => t.replace(/_/g, "").replace(/\u2014|--|\[\d+\]/g, " ").split(/\s+/).filter(Boolean);
      expect(words(clean), story.id).toEqual(words(story.text));
    }
  });

  it("prints with the body font as well as the stored text does", () => {
    for (const story of stories) expect(unprintableCharacters(cleanForPrint(story.text), bodyFont.characters), story.id).toEqual([]);
  });
});
