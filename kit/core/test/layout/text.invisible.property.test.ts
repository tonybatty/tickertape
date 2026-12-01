import fc from "fast-check";
import { expect, test } from "vitest";
import { INVISIBLE_CHARACTERS, LINE_BREAK_CHARACTERS } from "./arbitraries.js";
import { shapeText } from "../../src/layout/text.js";
import { makeFont } from "./fonts.js";

// Feature: receipt-layout, Property 33: Invisible characters and line breaks never print

const font = makeFont();
const base = fc.stringMatching(/^[a-z ]{0,40}$/);
const invisible = fc.constantFrom(...INVISIBLE_CHARACTERS);
const lineBreak = fc.constantFrom(...LINE_BREAK_CHARACTERS);

/** Inserts each item at its (modulo) position in the code points of `text`. */
function insertAt(text: string, inserts: readonly { at: number; value: string }[]): string {
  const out = Array.from(text);
  for (const { at, value } of inserts) out.splice(at % (out.length + 1), 0, value);
  return out.join("");
}

const shape = (text: string, columns: number) => {
  const { lines, notes } = shapeText([{ text, bold: false }], columns, font, false);
  return { lines: lines.map((l) => l.chars.map((c) => c.codePoint).join("")), notes };
};

test("Property 33: Invisible characters and line breaks never print", () => {
  fc.assert(
    fc.property(
      base,
      fc.array(fc.record({ at: fc.nat(100), value: invisible }), { maxLength: 8 }),
      fc.array(fc.record({ at: fc.nat(100), value: lineBreak }), { maxLength: 4 }),
      fc.integer({ min: 1, max: 30 }),
      (text, invisibles, breaks, columns) => {
        // Breaks go in first so the invisibles can land anywhere, even between CR and LF.
        const withBreaks = insertAt(text, breaks);
        const dirty = insertAt(withBreaks, invisibles);
        const cleaned = Array.from(withBreaks).join("");

        const result = shape(dirty, columns);
        expect(result.lines).toEqual(shape(cleaned, columns).lines);
        for (const line of result.lines) {
          for (const c of [...INVISIBLE_CHARACTERS, "\n", "\r", "\u0085", "\u2028", "\u2029"]) {
            expect(line).not.toContain(c);
          }
        }
        expect(result.notes).toEqual([]);
      },
    ),
    { numRuns: 200 },
  );
});

test("a trailing break adds no Row", () => {
  fc.assert(
    fc.property(base, lineBreak, fc.integer({ min: 1, max: 30 }), (text, b, columns) => {
      fc.pre(text.length > 0);
      expect(shape(text + b, columns).lines).toEqual(shape(text, columns).lines);
    }),
    { numRuns: 100 },
  );
});

test("unsupported-character positions count Invisible_Characters", () => {
  fc.assert(
    fc.property(fc.array(invisible, { maxLength: 6 }), fc.array(invisible, { maxLength: 6 }), (before, between) => {
      const text = `a${before.join("")}\u{1F600}${between.join("")}b\u{1F600}`;
      const { notes } = shape(text, 40);
      const expected = Array.from(text)
        .map((c, i) => (c === "\u{1F600}" ? i : -1))
        .filter((i) => i >= 0);
      expect(notes.map((n) => n.position)).toEqual(expected);
      expect(notes.every((n) => n.kind === "unsupported-character")).toBe(true);
    }),
    { numRuns: 100 },
  );
});
