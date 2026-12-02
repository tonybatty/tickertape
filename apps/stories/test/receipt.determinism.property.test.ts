import { diffBitmaps, layout, render, type PrinterProfile } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "../src/receipt/index.js";
import type { ShownStory } from "../src/story.js";
import { P384, P576 } from "./helpers/profiles.js";
import { arbReceiptStory } from "./helpers/receipt-arbitraries.js";

function bitmapOf(story: ShownStory, printer: PrinterProfile) {
  const built = buildReceipt(story, printer);
  if (!built.ok) throw new Error(built.message);
  const laid = layout(built.document, printer);
  if (!laid.ok) throw new Error(laid.message);
  const drawn = render(laid.page, printer);
  if (!drawn.ok) throw new Error(drawn.error.message);
  return drawn.bitmap;
}

// Feature: story-dispenser, Property 18: The same story prints the same dots. Validates: Requirement 6.10
describe("Property 18: The same story prints the same dots", () => {
  it("gives equal bitmaps on two runs", () => {
    fc.assert(
      fc.property(arbReceiptStory, fc.constantFrom(P384, P576), (story, printer) => {
        expect(diffBitmaps(bitmapOf(story, printer), bitmapOf(story, printer)).equal).toBe(true);
      }),
      { numRuns: 100 },
    );
  }, 120_000);
});
