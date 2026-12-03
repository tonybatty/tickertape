import { loadStories } from "@tickertape/story-library";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "../src/receipt/index.js";
import { formatWords, stubOf } from "../src/receipt/format.js";
import { receiptParts } from "../src/receipt/parts.js";
import { setSupplement } from "../src/receipt/supplement.js";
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
        expect(names.filter((n) => n !== "image")).toEqual(["textLine", "stub", "cut"]);
        expect(names.slice(-3)).toEqual(["textLine", "stub", "cut"]);
        const set = setSupplement(story, { width: 576, columns: 72 }).lines;
        expect(set.length).toBeGreaterThan(0);
        const stub = parts.at(-2)!;
        expect(stub["code"]).toBe(`${formatWords(story.words)} words`);
        expect(stub["note"]).toMatch(/^(Ghost story|Dark tale|Story), [135] min$/);
        expect(stub).toMatchObject(stubOf(story));
      }),
      { numRuns: 100 },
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
