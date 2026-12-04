import { engraveOrnament, getDot, layout, render } from "@tickertape/core";
import { loadStories } from "@tickertape/story-library";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "../src/receipt/index.js";
import { formatWords, stubOf } from "../src/receipt/format.js";
import { ticketText } from "../src/receipt/ticket.js";
import { receiptParts } from "../src/receipt/parts.js";
import { setSupplement } from "../src/receipt/supplement.js";
import { SCREEN_TEXT } from "../src/text.js";
import type { ShownStory } from "../src/story.js";
import { P384, P576 } from "./helpers/profiles.js";
import { arbReceiptStory } from "./helpers/receipt-arbitraries.js";

type Part = { name: string; [key: string]: unknown };

describe("the parts of the receipt", () => {
  // Feature: story-dispenser, Property 15: The receipt is set images, then the credit, the stub and the cut
  it("Property 15: The receipt is set images, then the credit, the stub and the cut", () => {
    fc.assert(
      fc.property(arbReceiptStory, (story) => {
        const parts = receiptParts(story) as Part[];
        const names = parts.map((p) => p.name);
        // The story is set as images, then the credit line, the stub and the cut (spec story-supplement, Requirement 7.2).
        expect(names[0]).toBe("image");
        expect(names.filter((n) => n !== "image")).toEqual(["textLine", "cut"]);
        // The ticket is the last picture (spec ticket-and-site-finish).
        expect(names.slice(-3)).toEqual(["textLine", "image", "cut"]);
        const set = setSupplement(story, { width: 576, columns: 72 });
        expect(set.lines.length).toBeGreaterThan(0);
        // The words of the set pages, read from the text field: the masthead first, one drop cap, the credits.
        expect(set.text[0]).toBe("Tickertape Supplement");
        expect(set.dropCap).not.toBeNull();
        expect(set.lines[0]!.startsWith(set.dropCap!)).toBe(true);
        expect(set.text.some((l) => l === `Translated by ${story.translator}`)).toBe(story.translator !== null);
        expect(set.text.includes(SCREEN_TEXT.awaitingReview)).toBe(story.status === "awaiting-review");
        const [title, code, note] = ticketText(story);
        expect(title).toBe("Story ticket");
        expect(code).toBe(`${formatWords(story.words)} words`);
        expect(note).toMatch(/^(Ghost story|Dark tale|Story), [135] min$/);
        expect([title, code, note]).toEqual([stubOf(story).title, stubOf(story).code, stubOf(story).note]);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: story-dispenser, Property 15: the page ends in one ornament, drawn as dots
  it("Property 15: the set page ends in exactly one ornament", () => {
    fc.assert(
      fc.property(arbReceiptStory, (story) => {
        const built = buildReceipt(story, P576);
        expect(built.ok).toBe(true);
        if (!built.ok) return;
        const laid = layout(built.document, P576);
        if (!laid.ok) throw new Error(laid.message);
        const drawn = render(laid.page, P576);
        if (!drawn.ok) throw new Error(drawn.error.message);
        const ornament = engraveOrnament({ width: 320, height: 22 });
        // The set images are 544 wide, centred on 576 dots, and the ornament is centred in them.
        const left = (576 - 320) / 2;
        let found = 0;
        for (let y = 0; y + 22 <= drawn.bitmap.height; y++) {
          let same = true;
          for (let r = 0; same && r < 22; r++) for (let x = 0; same && x < 320; x += 1) same = getDot(drawn.bitmap, left + x, y + r) === getDot(ornament, x, r);
          if (same) found += 1;
        }
        expect(found).toBe(1);
      }),
      { numRuns: 20 },
    );
  });

  // Feature: story-dispenser, Property 15: nothing printed as text touches the left edge of the paper
  it("keeps a left margin on the credit line and the stub", () => {
    fc.assert(
      fc.property(arbReceiptStory, (story) => {
        for (const printer of [P384, P576]) {
          const built = buildReceipt(story, printer);
          if (!built.ok) throw new Error(built.message);
          const laid = layout(built.document, printer);
          if (!laid.ok) throw new Error(laid.message);
          const texts = laid.page.placedItems.filter((i) => i.kind === "text" && (i.text ?? "").trim() !== "");
          expect(texts.length).toBeGreaterThan(0);
          for (const item of texts) expect(item.x, `${item.text} at ${printer.paperWidth}`).toBeGreaterThanOrEqual(12);
        }
      }),
      { numRuns: 30 },
    );
  });

  // Feature: story-dispenser, Property 17: Text stays inside the pieces' limits
  it("Property 17: Text stays inside the pieces' limits", () => {
    fc.assert(
      fc.property(arbReceiptStory, (story) => {
        expect(buildReceipt(story, P384).ok).toBe(true);
        expect(buildReceipt(story, P576).ok).toBe(true);
      }),
      { numRuns: 100 },
    );
    for (const story of loadStories({ release: false }).map((s): ShownStory => ({ ...s, words: 1250 }))) {
      for (const printer of [P384, P576]) expect(buildReceipt(story, printer).ok, story.id).toBe(true);
    }
  });

  it("returns a failure and does not throw for a story that is not valid", () => {
    const bad = { ...loadStories({ release: false })[0]!, words: 5, title: 42 as unknown as string };
    const result = buildReceipt(bad, P384);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).not.toMatch(/undefined|null|\[object/);
  });
});
