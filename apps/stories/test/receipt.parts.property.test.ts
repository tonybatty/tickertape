import { loadStories } from "@tickertape/story-library";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "../src/receipt/index.js";
import { formatWords, stubOf } from "../src/receipt/format.js";
import { receiptParts } from "../src/receipt/parts.js";
import type { ShownStory } from "../src/story.js";
import { P384, P576 } from "./helpers/profiles.js";
import { arbReceiptStory } from "./helpers/receipt-arbitraries.js";

type Part = { name: string; [key: string]: unknown };

describe("the parts of the receipt", () => {
  // Feature: story-dispenser, Property 15: The receipt uses the pieces, in the agreed order
  it("Property 15: The receipt uses the pieces, in the agreed order", () => {
    fc.assert(
      fc.property(arbReceiptStory, (story) => {
        const parts = receiptParts(story) as Part[];
        const names = parts.map((p) => p.name);
        expect(names[0]).toBe("masthead");
        expect(names.filter((n) => n === "dropCap")).toHaveLength(1);
        expect(names.filter((n) => n === "ornament")).toHaveLength(2);
        expect(names.slice(-2)).toEqual(["stub", "cut"]);
        const lines = parts.filter((p) => p.name === "textLine").map((p) => (p["text"] as { text: string }[])[0]!.text);
        expect(lines.some((l) => l.startsWith("Translated by "))).toBe(story.translator !== null);
        expect(lines.some((l) => l.startsWith("Awaiting review."))).toBe(story.status === "awaiting-review");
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
