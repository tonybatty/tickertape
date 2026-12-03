import { COLUMN_GUTTER, columnWidth, inkReport, layout, render } from "@tickertape/core";
import { loadStories } from "@tickertape/story-library";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "../src/receipt/index.js";
import { MAX_BLOCK, PAGE_DOTS, setSupplement } from "../src/receipt/supplement.js";
import type { ShownStory } from "../src/story.js";
import { P384, P576 } from "./helpers/profiles.js";
import { makeStory } from "./helpers/stories.js";

// Spec two-columns, story receipt. The tests set the choice themselves, so they hold whatever TWO_COLUMNS_ON says.

const WIDE = { width: 576, columns: 72 };
const NARROW = { width: 384, columns: 48 };
type ImagePart = { name: string; image: { width: number; height: number } };
const long = (n: number): string => Array.from({ length: n }, (_, i) => `word${i % 97}`).join(" ");
const shown = (): ShownStory[] => loadStories({ release: false }).map((s): ShownStory => ({ ...s, words: 1 }));
const images = (parts: unknown[]): ImagePart[] => (parts as ImagePart[]).filter((p) => p.name === "image");

describe("the story receipt in two columns", () => {
  // Feature: two-columns, Property 4: Same words. Validates: Requirements 1.5, 7.1
  it("Property 4: every library story has the same lines in one and two columns, in the same words", () => {
    for (const story of shown()) {
      const one = setSupplement(story, { ...WIDE, twoColumns: false });
      const two = setSupplement(story, { ...WIDE, twoColumns: true });
      // Lines break at different places, so the words are compared with the line breaks removed.
      const flat = (lines: string[]): string => lines.join(" ").replace(/\s+/g, "");
      expect(flat(two.lines), story.id).toBe(flat(one.lines));
      expect(two.dropCap).toBe(one.dropCap);
    }
  }, 120_000);

  // Feature: two-columns, Property 7: 58 mm is one column. Validates: Requirement 5.1
  it("Property 7: 58 mm paper gives the same parts with the choice on or off", () => {
    const story = makeStory({ text: `${long(300)}\n\n${long(200)}` });
    expect(JSON.stringify(setSupplement(story, { ...NARROW, twoColumns: true }).parts)).toBe(JSON.stringify(setSupplement(story, { ...NARROW, twoColumns: false }).parts));
  });

  // Feature: two-columns, Property 6: Switch off is the old picture. Validates: Requirement 5.2
  // The golden images (receipt.golden.test.ts) hold the old picture while the switch is off; this checks the pages.
  it("Property 6: two columns hold the same text in about the same number of pages", () => {
    const story = makeStory({ text: `${long(600)}\n\n${long(400)}` });
    const off = setSupplement(story, { ...WIDE, twoColumns: false });
    const on = setSupplement(story, { ...WIDE, twoColumns: true });
    expect(Math.abs(on.pages - off.pages)).toBeLessThanOrEqual(1);
  });

  // Feature: two-columns, Property 3: Page capacity. Validates: Requirements 3.1, 3.2, 3.4
  it("a page of two columns is no deeper than a one column page plus a line, and every image is at most 600 dots", () => {
    const story = makeStory({ text: `${long(900)}\n\n${long(500)}\n\n${long(300)}` });
    const two = setSupplement(story, { ...WIDE, twoColumns: true });
    for (const part of images(two.parts)) expect(part.image.height).toBeLessThanOrEqual(MAX_BLOCK);
    expect(two.pages).toBeGreaterThan(1);
    // The columns of a page sit in one image, 544 wide, no deeper than the page plus one line.
    const bodyImages = images(two.parts).filter((p) => p.image.width === 544 && p.image.height > 100);
    for (const part of bodyImages) expect(part.image.height).toBeLessThanOrEqual(PAGE_DOTS + 26 + 52 + 14);
  });

  it("joins two columns of equal width with a gutter", () => {
    expect(columnWidth(544) * 2 + COLUMN_GUTTER).toBe(544);
  });

  // Feature: two-columns, Property 9: Limits. Validates: Requirements 3.4, 6.1
  it("Property 9: every library story in two columns stays inside the ink limit at 80 mm", () => {
    for (const story of shown()) {
      const built = buildReceipt(story, P576, { twoColumns: true });
      if (!built.ok) throw new Error(built.message);
      const laid = layout(built.document, P576);
      if (!laid.ok) throw new Error(laid.message);
      const drawn = render(laid.page, P576);
      if (!drawn.ok) throw new Error(drawn.error.message);
      const report = inkReport(drawn.bitmap);
      expect(report.withinLimit, `${story.id} ink ${report.inkShare}`).toBe(true);
    }
  }, 120_000);

  it("58 mm receipts are the same with the choice on or off", () => {
    for (const story of shown().slice(0, 12)) {
      const a = buildReceipt(story, P384, { twoColumns: true });
      const b = buildReceipt(story, P384, { twoColumns: false });
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
  });
});
