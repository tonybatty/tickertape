// Spec paper-choices. Property names follow design.md.
import { PROFILE_58MM, PROFILE_80MM, getDot } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { RIDDLES } from "../../src/receipt/extras/riddles.js";
import { riddleFor } from "../../src/receipt/extras/picks.js";
import { rotate180 } from "../../src/receipt/broadsheet/compose.js";
import { GENTLE_BLOCK_WORDS, isGentle } from "../../src/receipt/gentle.js";
import { parseNews } from "../../src/receipt/news.js";
import { loadSettings, savedSections, sectionsFrom } from "../../src/receipt/store.js";
import { CHOOSABLE } from "../../src/receipt/types.js";
import { baseInput } from "../support.js";

const news = (items: string[], otd: Array<{ text: string; year: number }> = []): unknown => ({ news: items.map((story) => ({ story })), onthisday: otd });

describe("Property 9: isGentle matches whole listed words, any case", () => {
  it("blocks every listed word in any case and passes words that only contain one", () => {
    for (const w of GENTLE_BLOCK_WORDS) {
      expect(isGentle(`A ${w} today`), w).toBe(false);
      expect(isGentle(`A ${w.toUpperCase()} today`), w).toBe(false);
    }
    for (const ok of ["A warm welcome", "Awarded a prize", "Crashing waves of applause is not listed", "The warden smiles", "Flooded with joy"]) expect(isGentle(ok), ok).toBe(true);
  });
});

describe("Property 10: parseNews keeps gentle headlines in feed order and fills to two", () => {
  it("drops unkind headlines and keeps the others in order", () => {
    const r = parseNews(news(["Two people died in a crash.", "A new bridge opens.", "War spreads.", "Bees return to the hill.", "A cake wins a prize.", "Fourth item."]));
    expect(r.ok && r.day.headlines).toEqual(["A new bridge opens.", "Bees return to the hill.", "A cake wins a prize."]);
  });
  it("fills from gentle On this day items when fewer than two remain, and still prints On this day", () => {
    const r = parseNews(news(["A man was killed.", "A tree is planted."], [{ text: "A king is crowned.", year: 1000 }, { text: "Many died in a flood.", year: 1100 }, { text: "A bridge opens.", year: 1200 }, { text: "A zoo opens.", year: 1300 }]));
    expect(r.ok && r.day.headlines).toEqual(["A tree is planted.", "A bridge opens."]);
    expect(r.ok && r.day.onThisDay).toEqual({ year: 1000, text: "A king is crowned." });
  });
  it("never returns an unkind headline", () => {
    fc.assert(
      fc.property(fc.array(fc.constantFrom("A kind day.", "Rain and murder.", "Tulips bloom.", "A crash on the road", "Cats nap."), { maxLength: 8 }), (items) => {
        const r = parseNews(news(items));
        if (r.ok) for (const h of r.day.headlines) expect(isGentle(h)).toBe(true);
      }),
    );
  });
});

describe("Property 2: saved Choices round-trip and old data loads as all on", () => {
  it("loads old, damaged and versioned data", () => {
    const all = Object.fromEntries(CHOOSABLE.map((id) => [id, true]));
    for (const bad of [undefined, null, 5, "x", [], { v: 1 }, { v: 1, on: [] }, { weather: "no" }]) expect(sectionsFrom(bad), JSON.stringify(bad)).toEqual(all);
    expect(sectionsFrom({ weather: false }).weather).toBe(false);
    const on = { ...sectionsFrom(undefined), sudoku: false, riddle: false };
    expect(sectionsFrom(JSON.parse(JSON.stringify(savedSections(on))))).toEqual(on);
    expect(savedSections(on).v).toBe(1);
  });
  it("is part of the saved settings", () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    expect(loadSettings(storage, false).sections.sudoku).toBe(true);
  });
});

const wide = PROFILE_80MM;
const build = (over: Parameters<typeof baseInput>[0], profile = wide) => {
  const r = buildPaper(baseInput({ budgetCm: 500, storiesAddress: "https://example.org/tickertape/stories/", ...over }), profile, realKit, detectCapabilities(realKit, profile));
  if (!r.ok) throw new Error(r.message);
  return r;
};

describe("Properties 1, 3 and 4: Sections switches", () => {
  it("leaves out a Section that is off, with no words and a shorter paper", () => {
    const full = build({});
    const off = build({ sections: { sudoku: false, riddle: false, todos: false, storyStub: false } });
    expect(off.text).not.toContain("Sudoku");
    expect(off.text).not.toContain("A riddle");
    expect(off.text).not.toContain("Fancy a story?");
    expect(off.qr).toBeNull();
    expect(off.lengthCm).toBeLessThan(full.lengthCm);
    expect(off.fits.find((f) => f.part === "sudoku")).toMatchObject({ state: "left-out", reason: "Turned off in the order form." });
  });
  it("prints the same paper with every switch on as with no choices", () => {
    const on = Object.fromEntries(CHOOSABLE.map((id) => [id, true]));
    expect(build({ sections: on }).text).toBe(build({}).text);
  });
  it("keeps the edition-only Sections in their edition", () => {
    const all = Object.fromEntries(CHOOSABLE.map((id) => [id, true]));
    expect(build({ haunt: false, sections: all }).text).not.toContain("Card of the day");
    expect(build({ haunt: true, sections: all }).text.toLowerCase()).toContain("card of the day");
    expect(build({ haunt: true, sections: all }).text).not.toContain("Saying of the day");
  });
});

describe("Property 6: the riddles", () => {
  it("has 30 short riddles, each marked and answered", () => {
    expect(RIDDLES).toHaveLength(30);
    expect(new Set(RIDDLES.map((r) => r.id)).size).toBe(30);
    for (const r of RIDDLES) {
      expect(["traditional", "new"]).toContain(r.source);
      expect(r.text.length, r.id).toBeLessThanOrEqual(160);
      expect(r.answer.length, r.id).toBeGreaterThan(0);
    }
  });
});

describe("Properties 7 and 8: the answer is last, upside down, black, and there is no yesterday", () => {
  for (const [name, profile] of [["80 mm", PROFILE_80MM], ["58 mm", PROFILE_58MM]] as const) {
    it(`prints today's answer above the to-dos, last with none, and never yesterday's riddle (${name})`, () => {
      const r = build({ date: "2026-12-01", todos: ["Buy milk"] }, profile);
      const items = r.page.placedItems;
      const todayAnswer = riddleFor("2026-12-01").answer;
      const text = r.text.trim();
      expect(r.text).not.toContain("Yesterday's riddle");
      expect(r.text).not.toContain(riddleFor("2026-11-30").text);
      // Spec answer-and-stub-words: with to-dos, the answer comes before them, so a tear never takes it.
      expect(text.indexOf(todayAnswer)).toBeGreaterThan(-1);
      expect(text.indexOf(todayAnswer)).toBeLessThan(text.indexOf("Buy milk"));
      expect(text.indexOf("Fancy a story?")).toBeLessThan(text.indexOf(todayAnswer));
      // The pictures after the answer are the stub alone, and the answer is at least 9 dots tall.
      const noTodos = build({ date: "2026-12-01", todos: [] }, profile);
      expect(noTodos.text.trim().endsWith(todayAnswer)).toBe(true);
      const last = noTodos.page.placedItems[noTodos.page.placedItems.length - 1]!;
      expect(last.kind).toBe("image");
      expect(last.height).toBeGreaterThanOrEqual(9);
      // The to-dos make the paper longer by the stub, and the answer sits above the first tear: the answer's picture is
      // at the same height in both papers.
      expect(items.some((i) => i.kind === "image" && i.y === last.y)).toBe(true);
    });
  }
  it("is gone when the riddle is off", () => {
    const r = build({ sections: { riddle: false } });
    expect(r.text).not.toContain(riddleFor("2026-12-01").answer);
  });
  it("goes with the riddle when the length budget cuts it", () => {
    for (const cm of [20, 25, 30, 35]) {
      const r = build({ budgetCm: cm });
      const riddle = r.fits.find((f) => f.part === "riddle")!;
      if (riddle.state === "left-out") expect(r.text).not.toContain(riddleFor("2026-12-01").answer);
    }
  });
});

describe("rotate180", () => {
  it("moves each dot to the opposite corner and back", async () => {
    const { createBitmap, setDot } = await import("@tickertape/core");
    const b = createBitmap(5, 3);
    setDot(b, 0, 0, true);
    setDot(b, 3, 1, true);
    const r = rotate180(b);
    expect(getDot(r, 4, 2)).toBe(1);
    expect(getDot(r, 1, 1)).toBe(1);
    expect(getDot(r, 0, 0)).toBe(0);
    const again = rotate180(r);
    expect(getDot(again, 0, 0)).toBe(1);
    expect(getDot(again, 3, 1)).toBe(1);
  });
});


describe("Spec answer-and-stub-words: the QR block words", () => {
  it("reads Fancy a story? over Scan for the Story dispenser., with the code to the dispenser", () => {
    const r = build({});
    const flat = r.text.replace(/\s+/g, " ");
    expect(flat).toContain("Fancy a story?");
    expect(flat).toContain("Scan for the Story dispenser.");
    expect(flat).not.toContain("Another story?");
    expect(r.qr).toBe("https://example.org/tickertape/stories/");
  });
});
