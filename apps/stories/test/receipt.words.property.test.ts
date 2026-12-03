import { layout } from "@tickertape/core";
import { loadStories } from "@tickertape/story-library";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "../src/receipt/index.js";
import { drawable, setSupplement } from "../src/receipt/supplement.js";
import type { ShownStory } from "../src/story.js";
import { P384, P576, WIDTHS } from "./helpers/profiles.js";
import { arbReceiptStory } from "./helpers/receipt-arbitraries.js";
import { cleanText } from "./helpers/reading-text.js";
import type { PrinterProfile } from "@tickertape/core";

const KINDS = ["truncated", "part-removed", "budget-exceeded", "unsupported-character", "column-dropped"];

function laidOut(story: ShownStory, printer: PrinterProfile) {
  const built = buildReceipt(story, printer);
  if (!built.ok) throw new Error(built.message);
  const laid = layout(built.document, printer);
  if (!laid.ok) throw new Error(`${laid.field}: ${laid.message}`);
  return laid.page;
}

// The story is set as dots, so the words are checked in the lines that were drawn (spec story-supplement, Requirement 4.2).
const setWords = (story: ShownStory, printer: PrinterProfile): string =>
  cleanText(setSupplement(story, { width: Math.min(printer.printHeadWidth, printer.paperWidth), columns: 32 }).lines.join(""));

const library = (): ShownStory[] => loadStories({ release: false }).map((s) => ({ ...s, words: 1 }));

describe("the receipt keeps every word", () => {
  // Feature: story-dispenser, Property 13: The receipt keeps every word, in order
  it("Property 13: The receipt keeps every word, in order (random stories at 384, 512 and 576 dots)", () => {
    fc.assert(
      fc.property(arbReceiptStory, fc.constantFrom(...WIDTHS), (story, printer) => {
        const page = laidOut(story, printer);
        expect(page.placedItems.length).toBeGreaterThan(0);
        expect(setWords(story, printer)).toContain(cleanText(story.text));
      }),
      { numRuns: 100 },
    );
  });

  it("Property 13: every story of the local library at 58 mm and 80 mm", () => {
    for (const story of library()) {
      for (const printer of [P384, P576]) {
        // A macron the face lacks is drawn as its plain letter (Requirement 3.6).
        expect(setWords(story, printer), `${story.id} at ${printer.paperWidth}`).toContain(cleanText(drawable("serif", story.text.replace(/\s+/g, " "))));
      }
    }
  });

  // Feature: story-dispenser, Property 14: Nothing is cut or dropped
  it("Property 14: Nothing is cut or dropped (library, both papers)", () => {
    for (const story of library()) {
      for (const printer of [P384, P576]) {
        const kinds = laidOut(story, printer).layoutReport.map((n) => n.kind);
        expect(kinds.filter((k) => KINDS.includes(k)), `${story.id} at ${printer.paperWidth}`).toEqual([]);
      }
    }
  });

  it("Property 14: Nothing is cut or dropped (random printable stories)", () => {
    fc.assert(
      fc.property(arbReceiptStory, fc.constantFrom(...WIDTHS), (story, printer) => {
        const kinds = laidOut(story, printer).layoutReport.map((n) => n.kind);
        expect(kinds.filter((k) => KINDS.includes(k))).toEqual([]);
      }),
      { numRuns: 100 },
    );
  });
});
