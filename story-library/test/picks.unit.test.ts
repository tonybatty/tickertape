import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PICKS } from "../src/data/picks.js";
import { heldBackReasons } from "../src/held.js";
import type { Pick, StoryRecord } from "../src/types.js";
import { isDark } from "../src/words.js";
import { FIRST_CHOICE, RESERVE } from "./fakes/real-lists.js";

const research = (name: string): string =>
  readFileSync(new URL(`../../docs/research/${name}`, import.meta.url), "utf8");

const SHELVES = [1, 3, 5] as const;

// A record with no text yet, so the facts can be checked on their own.
const asRecord = (p: Pick): StoryRecord => ({
  id: p.id,
  title: p.title,
  author: p.author,
  translator: p.translator,
  selection: p.selection,
  order: p.order,
  mark: p.mark,
  markReason: p.markReason,
  text: "",
  textHash: "",
  unprintable: [],
  source: { ebook: p.ebook, urlRead: p.urls[0] as string, fileSha256: "", start: p.start, end: p.end },
  facts: p.facts,
});

describe("PICKS", () => {
  it("has 44 picks: ten first choice on each shelf, and the reserves, in `order`", () => {
    const expected = SHELVES.flatMap((shelf) => [...FIRST_CHOICE[shelf], ...RESERVE[shelf]]);
    expect(PICKS.map((p) => p.id).sort()).toEqual([...expected].sort());
    expect(PICKS).toHaveLength(44);
    expect(new Set(PICKS.map((p) => p.id)).size).toBe(44);
    for (const shelf of SHELVES) {
      expect(FIRST_CHOICE[shelf]).toHaveLength(10);
      FIRST_CHOICE[shelf].forEach((id, i) => {
        const pick = PICKS.find((p) => p.id === id);
        expect([pick?.selection, pick?.order]).toEqual(["first", i + 1]);
      });
      RESERVE[shelf].forEach((id, i) => {
        const pick = PICKS.find((p) => p.id === id);
        expect([pick?.selection, pick?.order]).toEqual(["reserve", i + 1]);
      });
    }
    expect(PICKS.filter((p) => p.selection === "first")).toHaveLength(30);
    expect(PICKS.some((p) => p.id === "chekhov-fat-and-thin")).toBe(false);
  });

  it("has a mark and a one-line reason of at most 200 characters for every pick, and no ghost flag", () => {
    for (const p of PICKS) {
      expect(["ghost", "dark", "neither"], p.id).toContain(p.mark);
      expect(p.markReason.trim(), p.id).not.toBe("");
      expect(p.markReason.length, p.id).toBeLessThanOrEqual(200);
      expect(p.markReason, p.id).not.toMatch(/[\r\n]/);
      expect(Object.keys(p), p.id).not.toContain("ghost");
      expect(Object.keys(p), p.id).not.toContain("ghostReason");
    }
  });

  it("has at least four dark tales among the first choices of every shelf, with ghost stories where they exist", () => {
    const byId = new Map(PICKS.map((p) => [p.id, p]));
    for (const shelf of SHELVES) {
      const marks = FIRST_CHOICE[shelf].map((id) => byId.get(id)?.mark ?? "neither");
      expect(marks.filter((m) => isDark(m)).length, `shelf ${shelf}`).toBeGreaterThanOrEqual(4);
      const ghosts = marks.filter((m) => m === "ghost").length;
      if (shelf === 1) expect(ghosts, "shelf 1 has no ghost story").toBe(0);
      else expect(ghosts, `shelf ${shelf}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("has the marks of the research for the stories the first research called out", () => {
    const mark = (id: string): string | undefined => PICKS.find((p) => p.id === id)?.mark;
    expect(mark("poe-shadow-a-parable")).toBe("ghost");
    expect(mark("bierce-present-at-a-hanging")).toBe("ghost");
    expect(mark("hearn-jiu-roku-zakura")).toBe("ghost");
    expect(mark("aesop-the-old-man-and-death")).toBe("dark");
    expect(mark("grimm-mr-korbes")).toBe("dark");
    expect(mark("saki-the-open-window")).toBe("neither");
    expect(mark("chekhov-joy")).toBe("neither");
  });

  it("passes the facts check for every pick", () => {
    for (const p of PICKS) expect(heldBackReasons(asRecord(p)), p.id).toEqual([]);
  });

  it("matches the research markers, ebook number and first URL, and each CSV row", () => {
    const markers = JSON.parse(research("story-candidates.markers.json")) as {
      id: string;
      ebook: number;
      urlRead: string;
      start: { line: string; occ: number };
      end: { line: string; occ: number };
    }[];
    const csv = research("story-candidates.csv");
    for (const p of PICKS) {
      const m = markers.find((x) => x.id === p.id);
      expect(m, p.id).toBeDefined();
      if (m === undefined) continue;
      expect(p.start, p.id).toEqual({ line: m.start.line, occurrence: m.start.occ });
      expect(p.end, p.id).toEqual({ line: m.end.line, occurrence: m.end.occ });
      expect(p.ebook, p.id).toBe(m.ebook);
      expect(p.urls[0], p.id).toBe(m.urlRead);
      expect(csv, p.id).toContain(`\n${p.id},`);
    }
    expect(markers).toHaveLength(44);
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

  it("has Bierce, Hearn and Saki with no translator, a source for each fact, and the years the research gives", () => {
    const text = research("story-candidates.md");
    const expected: Record<string, { died: number; edition: number }> = {
      bierce: { died: 1914, edition: 1918 },
      hearn: { died: 1904, edition: 1904 },
      saki: { died: 1916, edition: 1914 },
    };
    const added = PICKS.filter((p) => /^(bierce|hearn|saki)-/.test(p.id));
    expect(added).toHaveLength(17);
    for (const p of added) {
      const want = expected[p.id.split("-")[0] as string] as { died: number; edition: number };
      expect(p.translator, p.id).toBeNull();
      expect(p.facts.translatorDied, p.id).toBeNull();
      expect(p.facts.authors, p.id).toHaveLength(1);
      const a = p.facts.authors[0];
      expect([a?.died, a?.ancient, a?.verified], p.id).toEqual([want.died, false, true]);
      expect(a?.sourceUrl, p.id).toMatch(/^https:\/\//);
      expect(p.facts.editionYear.value, p.id).toBe(want.edition);
      expect(p.facts.editionYear.sourceUrl, p.id).toMatch(/^https:\/\//);
      expect(p.facts.editionYear.verified, p.id).toBe(true);
      expect(text, p.id).toContain(a?.sourceUrl);
      expect(text, p.id).toContain(p.facts.editionYear.sourceUrl);
    }
    // Bierce has no death date, and the note says so.
    for (const p of added.filter((x) => x.id.startsWith("bierce-"))) {
      expect(p.facts.authors[0]?.note ?? "", p.id).toContain("no death date is known");
    }
  });
});
