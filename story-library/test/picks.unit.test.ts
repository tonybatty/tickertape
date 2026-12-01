import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PICKS } from "../src/data/picks.js";
import { heldBackReasons } from "../src/held.js";
import type { Pick, StoryRecord } from "../src/types.js";

const research = (name: string): string =>
  readFileSync(new URL(`../../docs/research/${name}`, import.meta.url), "utf8");

const FIRST_CHOICE: Record<number, string[]> = {
  1: ["aesop-the-old-man-and-death", "aesop-the-wolf-in-sheeps-clothing", "aesop-the-ass-in-the-lions-skin", "aesop-the-dog-and-the-shadow"],
  3: ["grimm-mr-korbes", "grimm-the-death-of-the-hen", "andersen-the-dumb-book", "chekhov-joy"],
  5: ["poe-shadow-a-parable", "grimm-the-wolf-and-the-seven-little-goats", "chekhov-the-death-of-a-government-clerk", "andersen-a-leaf-from-the-sky"],
};
const RESERVE: Record<number, string[]> = {
  1: ["aesop-the-lark-burying-her-father", "aesop-the-lamp"],
  3: ["grimm-the-mouse-the-bird-and-the-sausage", "andersen-in-a-thousand-years"],
  5: ["grimm-the-elves", "grimm-mother-hulda"],
};

// A record with no text yet, so the facts can be checked on their own.
const asRecord = (p: Pick): StoryRecord => ({
  id: p.id,
  title: p.title,
  author: p.author,
  translator: p.translator,
  selection: p.selection,
  order: p.order,
  ghost: p.ghost,
  ghostReason: p.ghostReason,
  text: "",
  textHash: "",
  unprintable: [],
  source: { ebook: p.ebook, urlRead: p.urls[0] as string, fileSha256: "", start: p.start, end: p.end },
  facts: p.facts,
});

describe("PICKS", () => {
  it("has the 18 ids, selections and orders of Requirement 17, in order", () => {
    const expected = [1, 3, 5].flatMap((shelf) => FIRST_CHOICE[shelf] as string[]).concat([1, 3, 5].flatMap((shelf) => RESERVE[shelf] as string[]));
    expect(PICKS.map((p) => p.id).sort()).toEqual([...expected].sort());
    expect(PICKS).toHaveLength(18);
    for (const shelf of [1, 3, 5]) {
      (FIRST_CHOICE[shelf] as string[]).forEach((id, i) => {
        const pick = PICKS.find((p) => p.id === id);
        expect([pick?.selection, pick?.order]).toEqual(["first", i + 1]);
      });
      (RESERVE[shelf] as string[]).forEach((id, i) => {
        const pick = PICKS.find((p) => p.id === id);
        expect([pick?.selection, pick?.order]).toEqual(["reserve", i + 1]);
      });
    }
    expect(PICKS.some((p) => p.id === "chekhov-fat-and-thin")).toBe(false);
  });

  it("has a one-line ghost reason of at most 200 characters for every pick", () => {
    for (const p of PICKS) {
      expect(p.ghostReason.trim(), p.id).not.toBe("");
      expect(p.ghostReason.length, p.id).toBeLessThanOrEqual(200);
      expect(p.ghostReason, p.id).not.toMatch(/[\r\n]/);
    }
  });

  it("marks only poe-shadow-a-parable as a ghost story", () => {
    expect(PICKS.filter((p) => p.ghost).map((p) => p.id)).toEqual(["poe-shadow-a-parable"]);
  });

  it("passes the facts check for every pick", () => {
    for (const p of PICKS) expect(heldBackReasons(asRecord(p)), p.id).toEqual([]);
  });

  it("matches the research markers, ebook number and first URL", () => {
    const markers = JSON.parse(research("story-candidates.markers.json")) as {
      id: string;
      ebook: number;
      urlRead: string;
      start: { line: string; occ: number };
      end: { line: string; occ: number };
    }[];
    for (const p of PICKS) {
      const m = markers.find((x) => x.id === p.id);
      expect(m, p.id).toBeDefined();
      if (m === undefined) continue;
      expect(p.start, p.id).toEqual({ line: m.start.line, occurrence: m.start.occ });
      expect(p.end, p.id).toEqual({ line: m.end.line, occurrence: m.end.occ });
      expect(p.ebook, p.id).toBe(m.ebook);
      expect(p.urls[0], p.id).toBe(m.urlRead);
    }
  });

  it("has the two Grimm authors, and one ancient Aesop", () => {
    for (const p of PICKS.filter((x) => x.id.startsWith("grimm-"))) {
      expect(p.facts.authors.map((a) => [a.name, a.died])).toEqual([["Jacob Grimm", 1863], ["Wilhelm Grimm", 1859]]);
    }
    for (const p of PICKS.filter((x) => x.id.startsWith("aesop-"))) {
      expect(p.facts.authors).toHaveLength(1);
      const a = p.facts.authors[0];
      expect([a?.name, a?.died, a?.ancient]).toEqual(["Aesop", null, true]);
      expect(a?.note ?? "").not.toBe("");
    }
  });

  it("has sourced Poe and Chekhov edition years that the research names", () => {
    const text = research("story-candidates.md");
    for (const p of PICKS.filter((x) => x.id.startsWith("poe-") || x.id.startsWith("chekhov-"))) {
      expect(p.facts.editionYear.sourceUrl, p.id).toMatch(/^https:\/\//);
      expect(text, p.id).toContain(p.facts.editionYear.sourceUrl);
    }
    expect(PICKS.find((p) => p.id === "poe-shadow-a-parable")?.facts.editionYear.value).toBe(1903);
    expect(PICKS.find((p) => p.id === "chekhov-joy")?.facts.editionYear.value).toBe(1922);
  });
});
