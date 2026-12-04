import { fillText } from "@tickertape/web";
import fc from "fast-check";
import { describe, it } from "vitest";
import { OVERRIDES, SCREEN_TEXT, choiceAnyLabel, choiceDarkLabel, shelfLabel } from "../src/text.js";
import { expect } from "vitest";

// Feature: story-dispenser, Property 21: The words follow the style rules. Validates: Requirements 2.1, 16.1, 16.2

const strings = (): string[] => {
  const out: string[] = [];
  for (const value of [...Object.values(SCREEN_TEXT), ...Object.values(OVERRIDES)]) {
    if (typeof value === "string") out.push(fillText(value, { minutes: 3 }));
    else out.push(...value.map((item) => fillText(item, { minutes: 3 })));
  }
  return out;
};

describe("Property 21: The words follow the style rules", () => {
  it("holds no dash, exclamation mark or missing-fact word", () => {
    for (const text of strings()) {
      expect(text, text).not.toMatch(/[\u2014\u2013!]/);
      expect(text, text).not.toMatch(/\b(null|undefined|NaN)\b/);
      expect(text, text).not.toMatch(/\{/);
      expect(text.trim(), "empty string").not.toBe("");
    }
  });

  it("starts every printing label with Print, and every key label with Choose (a key only chooses, print-controls spec)", () => {
    fc.assert(
      fc.property(fc.constantFrom(1, 3, 5), (minutes) => {
        expect(shelfLabel(minutes).startsWith("Choose")).toBe(true);
        for (const label of [choiceDarkLabel(minutes), choiceAnyLabel(minutes)]) {
          expect(label.startsWith("Print")).toBe(true);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("words the three shelf labels exactly", () => {
    expect([1, 3, 5].map(shelfLabel)).toEqual(["Choose a 1 minute story", "Choose a 3 minute story", "Choose a 5 minute story"]);
  });
});
