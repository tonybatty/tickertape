import fc from "fast-check";
import { expect, test } from "vitest";
import { TRUNCATION_MARKER, truncateLine } from "../../src/layout/truncate.js";
import type { ShapedChar } from "../../src/layout/types.js";

// Feature: receipt-layout, Property 11: Truncation always ends in the marker and stays in bounds

const toChars = (s: string): ShapedChar[] => Array.from(s).map((codePoint) => ({ codePoint, bold: false, isPlaceholder: false }));
const join = (chars: readonly ShapedChar[]) => chars.map((c) => c.codePoint).join("");

test("Property 11: Truncation always ends in the marker and stays in bounds", () => {
  fc.assert(
    fc.property(fc.stringMatching(/^[a-zA-Z ]{1,60}$/), fc.integer({ min: 1, max: 40 }), (text, columns) => {
      const path = ["parts", 1];
      const { line, notes } = truncateLine(toChars(text), columns, path);
      expect(line.chars.length).toBeLessThanOrEqual(columns);
      if (text.length <= columns) {
        expect(join(line.chars)).toBe(text);
        expect(line.truncated).toBe(false);
        expect(notes).toEqual([]);
      } else {
        const out = join(line.chars);
        expect(out.endsWith(TRUNCATION_MARKER)).toBe(true);
        // Keeps as many characters as fit beside the marker.
        expect(out).toBe(text.slice(0, columns - 1) + TRUNCATION_MARKER);
        expect(line.truncated).toBe(true);
        expect(notes).toEqual([{ kind: "truncated", path, truncation: "text", removedCount: text.length - (columns - 1) }]);
      }
    }),
    { numRuns: 200 },
  );
});

test("Property 11: a number that is too wide ends in the marker and stays in bounds", () => {
  fc.assert(
    fc.property(fc.stringMatching(/^[1-9][0-9]{4,30}$/), fc.integer({ min: 1, max: 4 }), (digits, columns) => {
      const { line, notes } = truncateLine(toChars(digits), columns, []);
      const out = join(line.chars);
      expect(out.length).toBe(columns);
      expect(out.endsWith(TRUNCATION_MARKER)).toBe(true);
      expect(notes[0]).toMatchObject({ kind: "truncated", truncation: "overflow" });
    }),
    { numRuns: 100 },
  );
});
