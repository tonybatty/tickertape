import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { bodyFont } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { STORIES } from "../src/data/index.js";
import { PICKS } from "../src/data/picks.js";
import { SLUR_LIST } from "../src/data/slurs.js";
import { unprintableCharacters } from "../src/printable.js";
import { screenText } from "../src/screen.js";
import { shelvesWithoutGhost } from "../src/select.js";
import { countWords, shelfFor } from "../src/words.js";

const sha256 = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");

const ORDER = [
  "aesop-the-old-man-and-death", "aesop-the-wolf-in-sheeps-clothing", "aesop-the-ass-in-the-lions-skin", "aesop-the-dog-and-the-shadow",
  "grimm-mr-korbes", "grimm-the-death-of-the-hen", "andersen-the-dumb-book", "chekhov-joy",
  "poe-shadow-a-parable", "grimm-the-wolf-and-the-seven-little-goats", "chekhov-the-death-of-a-government-clerk", "andersen-a-leaf-from-the-sky",
  "aesop-the-lark-burying-her-father", "aesop-the-lamp",
  "grimm-the-mouse-the-bird-and-the-sausage", "andersen-in-a-thousand-years",
  "grimm-the-elves", "grimm-mother-hulda",
];

// The "Picks" table of the research file: id, words and shelf.
function researchTable(): Map<string, { words: number; shelf: number }> {
  const md = readFileSync(new URL("../../docs/research/story-candidates.md", import.meta.url), "utf8");
  const section = md.slice(md.indexOf("## Picks"), md.indexOf("## Other candidates"));
  const rows = new Map<string, { words: number; shelf: number }>();
  for (const line of section.split("\n")) {
    const cells = line.split("|").map((c) => c.trim());
    const id = /^`([^`]+)`$/.exec(cells[1] ?? "")?.[1];
    if (id === undefined) continue;
    rows.set(id, { words: Number(cells[6]), shelf: Number((cells[7] ?? "").split(" ")[0]) });
  }
  return rows;
}

describe("the 18 stored stories", () => {
  it("are 18 records in the order of Requirement 17", () => {
    expect(STORIES.map((s) => s.id)).toEqual(ORDER);
  });

  it("match the story files on disk and the picks", () => {
    const files = readdirSync(new URL("../src/data/stories/", import.meta.url)).filter((f) => f.endsWith(".ts"));
    expect(files.map((f) => f.replace(/\.ts$/, "")).sort()).toEqual([...ORDER].sort());
    for (const pick of PICKS) {
      const record = STORIES.find((s) => s.id === pick.id);
      expect(record, pick.id).toBeDefined();
      if (record === undefined) continue;
      expect(
        { id: record.id, title: record.title, author: record.author, translator: record.translator, selection: record.selection, order: record.order, ghost: record.ghost, ghostReason: record.ghostReason, facts: record.facts, start: record.source.start, end: record.source.end, ebook: record.source.ebook },
        pick.id,
      ).toEqual({ id: pick.id, title: pick.title, author: pick.author, translator: pick.translator, selection: pick.selection, order: pick.order, ghost: pick.ghost, ghostReason: pick.ghostReason, facts: pick.facts, start: pick.start, end: pick.end, ebook: pick.ebook });
    }
  });

  it("have a SHA-256 that matches the text, and a changed letter does not", () => {
    for (const s of STORIES) {
      expect(sha256(s.text), s.id).toBe(s.textHash);
      const changed = `${s.text.slice(0, -1)}${s.text.endsWith("Z") ? "Y" : "Z"}`;
      expect(sha256(changed), s.id).not.toBe(s.textHash);
    }
  });

  it("have an unprintable list that is worked out again and is empty", () => {
    for (const s of STORIES) {
      expect(unprintableCharacters(s.text, bodyFont.characters), s.id).toEqual([...s.unprintable]);
      expect(s.unprintable, s.id).toEqual([]);
    }
  });

  it("have the words and shelf of the research table", () => {
    const table = researchTable();
    expect(table.size).toBe(18);
    for (const s of STORIES) {
      const row = table.get(s.id);
      expect(countWords(s.text), s.id).toBe(row?.words);
      expect(shelfFor(countWords(s.text)), s.id).toBe(row?.shelf);
    }
  });

  it("have clean lines, no illustrations and no screening hit", () => {
    for (const s of STORIES) {
      for (const line of s.text.split("\n")) {
        expect(line, s.id).not.toMatch(/^[ \t\r]|[ \t\r]$/);
      }
      expect(s.text, s.id).not.toContain("[Illustration");
      const hits = screenText(s.text, SLUR_LIST.terms).filter(
        (h) => !SLUR_LIST.exceptions.some((e) => e.id === s.id && e.term === h.term),
      );
      expect(hits, s.id).toEqual([]);
    }
  });

  it("leave shelves 1 and 3 with no ghost story", () => {
    const shelved = STORIES.flatMap((s) => {
      const shelf = shelfFor(countWords(s.text));
      return shelf === null ? [] : [{ shelf, ghost: s.ghost }];
    });
    expect(shelvesWithoutGhost(shelved)).toEqual([1, 3]);
  });
});
