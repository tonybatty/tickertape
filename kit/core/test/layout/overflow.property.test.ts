import fc from "fast-check";
import { expect, test } from "vitest";
import { TRUNCATION_MARKER } from "../../src/layout/truncate.js";
import { shapeText } from "../../src/layout/text.js";
import { makeFont } from "./fonts.js";

// Feature: receipt-layout, Property 39: A number that cannot fit is cut with a mark, reported, and stays on the paper

const font = makeFont();
const numeric = fc.stringMatching(/^[+-]?[£€]?[1-9][0-9]{0,2}([,.][0-9]{1,3}){0,4}%?$/);

test("Property 39: A number that cannot fit is cut with a mark, reported, and stays on the paper", () => {
  fc.assert(
    fc.property(
      numeric,
      fc.integer({ min: 1, max: 20 }),
      fc.boolean(),
      fc.array(fc.constantFrom("\u00AD", "\u200B", "\uFEFF"), { maxLength: 3 }),
      (value, columns, forced, invisibles) => {
        fc.pre(value.length > columns);
        const path = ["parts", 4];
        // Invisible_Characters inside the number are ignored before it is measured.
        const dirty = invisibles.join("") + value.slice(0, 1) + invisibles.join("") + value.slice(1);
        const { lines, notes } = shapeText([{ text: dirty, bold: true }], columns, font, forced, path);

        expect(lines).toHaveLength(1);
        const out = lines[0]!.chars.map((c) => c.codePoint).join("");
        expect(out).toBe(Array.from(value).slice(0, columns - 1).join("") + TRUNCATION_MARKER);
        expect(out.length).toBeLessThanOrEqual(columns);
        expect(lines[0]!.truncated).toBe(true);
        expect(notes).toEqual([
          { kind: "truncated", path, truncation: "overflow", removedCount: value.length - (columns - 1) },
        ]);
      },
    ),
    { numRuns: 200 },
  );
});

test("Property 39: a number that fits is untouched and unreported", () => {
  fc.assert(
    fc.property(numeric, fc.integer({ min: 0, max: 10 }), (value, extra) => {
      const { lines, notes } = shapeText([{ text: value, bold: false }], value.length + extra, font, false);
      expect(lines.map((l) => l.chars.map((c) => c.codePoint).join(""))).toEqual([value]);
      expect(notes).toEqual([]);
    }),
    { numRuns: 100 },
  );
});
