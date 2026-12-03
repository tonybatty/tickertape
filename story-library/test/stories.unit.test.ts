import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { bodyFont } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { STORIES } from "../src/data/index.js";
import { PICKS } from "../src/data/picks.js";
import { REJECTIONS } from "../src/data/rejections.js";
import { REVIEWS } from "../src/data/reviews.js";
import { heldBackReasons } from "../src/held.js";
import { unprintableCharacters } from "../src/printable.js";
import { reviewIsValid, selectStories, shelvesThinOnDark, shelvesWithoutGhost } from "../src/select.js";
import { SHELVES, countWords, isDark, shelfFor } from "../src/words.js";
import { FIRST_CHOICE, RESERVE } from "./fakes/real-lists.js";

const sha256 = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");
const research = (name: string): string => readFileSync(new URL(`../../docs/research/${name}`, import.meta.url), "utf8");

// The ids of the first research, whose texts and hashes must not have changed (Property 9).
const FIRST_BUILD = [
  "aesop-the-old-man-and-death", "aesop-the-wolf-in-sheeps-clothing", "aesop-the-ass-in-the-lions-skin", "aesop-the-dog-and-the-shadow",
  "grimm-mr-korbes", "grimm-the-death-of-the-hen", "andersen-the-dumb-book", "chekhov-joy",
  "poe-shadow-a-parable", "grimm-the-wolf-and-the-seven-little-goats", "chekhov-the-death-of-a-government-clerk", "andersen-a-leaf-from-the-sky",
  "aesop-the-lark-burying-her-father", "aesop-the-lamp",
  "grimm-the-mouse-the-bird-and-the-sausage", "andersen-in-a-thousand-years",
  "grimm-the-elves", "grimm-mother-hulda",
];
// The text hashes of those 18, written in the research on 1 December before the mark field existed.
const FIRST_HASHES: Record<string, string> = {
  "aesop-the-ass-in-the-lions-skin": "5ba5c7276c91", "aesop-the-dog-and-the-shadow": "e24a05de9571", "aesop-the-lamp": "8b8b324fae93",
  "aesop-the-lark-burying-her-father": "1308cd51a4fc", "aesop-the-old-man-and-death": "25d816bfcdaa", "aesop-the-wolf-in-sheeps-clothing": "7aa97cf38d38",
  "andersen-a-leaf-from-the-sky": "ec7bd2a31397", "andersen-in-a-thousand-years": "8d0a2bfb8d6b", "andersen-the-dumb-book": "494c0786c0c9",
  "chekhov-joy": "d8bb16a74305", "chekhov-the-death-of-a-government-clerk": "a16837006d5a", "grimm-mother-hulda": "d0d687bcfa3c",
  "grimm-mr-korbes": "a7a03858b874", "grimm-the-death-of-the-hen": "a300449eddea", "grimm-the-elves": "39e377269c5f",
  "grimm-the-mouse-the-bird-and-the-sausage": "c51d024daf5a", "grimm-the-wolf-and-the-seven-little-goats": "6d03a519fd25", "poe-shadow-a-parable": "1fbc9cb58f09",
};

const ALL_IDS = SHELVES.flatMap((shelf) => [...FIRST_CHOICE[shelf], ...RESERVE[shelf]]);

// The "Picks" table of the research file: id, words and shelf.
function researchTable(): Map<string, { words: number; shelf: number }> {
  const md = research("story-candidates.md");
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

describe("the 44 stored stories", () => {
  it("are 44 records, shelf by shelf, first choice and then reserve", () => {
    expect(STORIES.map((s) => s.id)).toEqual(ALL_IDS);
  });

  it("match the story files on disk and the picks", () => {
    const files = readdirSync(new URL("../src/data/stories/", import.meta.url)).filter((f) => f.endsWith(".ts"));
    expect(files.map((f) => f.replace(/\.ts$/, "")).sort()).toEqual([...ALL_IDS].sort());
    for (const pick of PICKS) {
      const record = STORIES.find((s) => s.id === pick.id);
      expect(record, pick.id).toBeDefined();
      if (record === undefined) continue;
      expect(
        { id: record.id, title: record.title, author: record.author, translator: record.translator, order: record.order, mark: record.mark, markReason: record.markReason, facts: record.facts, start: record.source.start, end: record.source.end, ebook: record.source.ebook },
        pick.id,
      ).toEqual({ id: pick.id, title: pick.title, author: pick.author, translator: pick.translator, order: pick.order, mark: pick.mark, markReason: pick.markReason, facts: pick.facts, start: pick.start, end: pick.end, ebook: pick.ebook });
    }
  });

  it("have a SHA-256 that matches the text, and a changed letter does not", () => {
    for (const s of STORIES) {
      expect(sha256(s.text), s.id).toBe(s.textHash);
      const changed = `${s.text.slice(0, -1)}${s.text.endsWith("Z") ? "Y" : "Z"}`;
      expect(sha256(changed), s.id).not.toBe(s.textHash);
    }
  });

  it("Property 9: keep the text of the first 18 exactly as the first research stored it", () => {
    // Feature: dark-tales, Property 9: Stored data is unchanged except for the mark
    expect(FIRST_BUILD).toHaveLength(18);
    for (const id of FIRST_BUILD) {
      const record = STORIES.find((s) => s.id === id);
      expect(record?.textHash.slice(0, 12), id).toBe(FIRST_HASHES[id]);
      expect(record?.unprintable, id).toEqual([]);
    }
  });

  it("Property 9: keep the markers and facts of the first 18 exactly as master stored them", () => {
    // Feature: dark-tales, Property 9: Stored data is unchanged except for the mark
    // first-build-picks.json is the 18 picks of master (stage 4), without the ghost fields. `selection` and `order` are left out on purpose: the dark-tales list moves stories between first choice and reserve.
    const first = JSON.parse(readFileSync(new URL("./first-build-picks.json", import.meta.url), "utf8")) as Record<string, unknown>[];
    expect(first.map((p) => p["id"]).sort()).toEqual([...FIRST_BUILD].sort());
    for (const old of first) {
      const id = String(old["id"]);
      const pick = PICKS.find((p) => p.id === id);
      const record = STORIES.find((s) => s.id === id);
      expect(pick, id).toBeDefined();
      expect(record, id).toBeDefined();
      if (pick === undefined || record === undefined) continue;
      const expected = { title: old["title"], author: old["author"], translator: old["translator"], ebook: old["ebook"], urls: old["urls"], start: old["start"], end: old["end"], facts: old["facts"] };
      expect({ title: pick.title, author: pick.author, translator: pick.translator, ebook: pick.ebook, urls: pick.urls, start: pick.start, end: pick.end, facts: pick.facts }, id).toEqual(expected);
      expect({ title: record.title, author: record.author, translator: record.translator, ebook: record.source.ebook, urls: pick.urls, start: record.source.start, end: record.source.end, facts: record.facts }, id).toEqual(expected);
    }
  });

  it("have an unprintable list that is worked out again and is empty", () => {
    for (const s of STORIES) {
      expect(unprintableCharacters(s.text, bodyFont.characters), s.id).toEqual([...s.unprintable]);
      expect(s.unprintable, s.id).toEqual([]);
    }
  });

  it("have the words and shelf of the research table and of the markers file", () => {
    const table = researchTable();
    expect(table.size).toBe(44);
    const markers = JSON.parse(research("story-candidates.markers.json")) as { id: string; words: number; hash: string }[];
    for (const s of STORIES) {
      const row = table.get(s.id);
      expect(countWords(s.text), s.id).toBe(row?.words);
      expect(shelfFor(countWords(s.text)), s.id).toBe(row?.shelf);
      const m = markers.find((x) => x.id === s.id);
      expect(m?.words, s.id).toBe(countWords(s.text));
      expect(m?.hash, s.id).toBe(s.textHash);
    }
  });

  it("put every story on the shelf its list says", () => {
    for (const shelf of SHELVES) {
      for (const id of [...FIRST_CHOICE[shelf], ...RESERVE[shelf]]) {
        const record = STORIES.find((s) => s.id === id);
        expect(shelfFor(countWords(record?.text ?? "")), id).toBe(shelf);
      }
    }
  });

  it("have clean lines, and no illustrations", () => {
    for (const s of STORIES) {
      for (const line of s.text.split("\n")) {
        expect(line, s.id).not.toMatch(/^[ \t\r]|[ \t\r]$/);
      }
      expect(s.text, s.id).not.toContain("[Illustration");
    }
  });

  it("are held back by no rule", () => {
    for (const s of STORIES) expect(heldBackReasons(s), s.id).toEqual([]);
  });

  it("leave shelf 1 with no ghost story, and every shelf with at least four dark tales", () => {
    const shelved = STORIES.flatMap((s) => {
      const shelf = shelfFor(countWords(s.text));
      return shelf === null ? [] : [{ shelf, mark: s.mark }];
    });
    expect(shelvesWithoutGhost(shelved)).toEqual([1]);
    expect(shelvesThinOnDark(shelved)).toEqual([]);
    const firsts = STORIES.filter((s) => s.selection === "first");
    expect(firsts).toHaveLength(30);
    for (const shelf of SHELVES) {
      const onShelf = firsts.filter((s) => shelfFor(countWords(s.text)) === shelf);
      expect(onShelf, `shelf ${shelf}`).toHaveLength(10);
      expect(onShelf.filter((s) => isDark(s.mark)).length, `shelf ${shelf}`).toBeGreaterThanOrEqual(4);
    }
  });

  it("have no ghost field, and every Review and Rejection fits a real story", () => {
    for (const s of STORIES) {
      expect(Object.keys(s), s.id).not.toContain("ghost");
      expect(Object.keys(s), s.id).not.toContain("ghostReason");
    }
    const byId = new Map(STORIES.map((s) => [s.id, s] as const));
    for (const review of REVIEWS) {
      const story = byId.get(review.id);
      expect(story, `review of unknown story ${review.id}`).toBeDefined();
      expect(review.textHash, review.id).toBe(sha256(story!.text));
      expect(review.textHash, review.id).toBe(story!.textHash);
      expect(review.mark, review.id).toBe(story!.mark);
      expect(review.markReason, review.id).toBe(story!.markReason);
      expect(reviewIsValid(review, story!), review.id).toBe(true);
    }
    for (const rejection of REJECTIONS) {
      expect(byId.has(rejection.id), `rejection of unknown story ${rejection.id}`).toBe(true);
      expect(rejection.reason.trim(), rejection.id).not.toBe("");
    }
    // Neither list holds an id twice, and no story is both reviewed and rejected.
    expect(new Set(REVIEWS.map((r) => r.id)).size).toBe(REVIEWS.length);
    expect(new Set(REJECTIONS.map((r) => r.id)).size).toBe(REJECTIONS.length);
    const rejected = new Set(REJECTIONS.map((r) => r.id));
    for (const review of REVIEWS) expect(rejected.has(review.id), `${review.id} is reviewed and rejected`).toBe(false);
  });

  it("ship no story at all when no Review and no Rejection is given", () => {
    // The state before Tony's reviews, kept as a check on the selection code: empty fakes in place of the real lists.
    expect(selectStories({ records: STORIES, reviews: [], rejections: [] }, { release: true })).toEqual([]);
    const preview = selectStories({ records: STORIES, reviews: [], rejections: [] }, { release: false });
    expect(preview.length).toBeGreaterThan(0);
    for (const s of preview) expect(s.status, s.id).toBe("awaiting-review");
  });
});
