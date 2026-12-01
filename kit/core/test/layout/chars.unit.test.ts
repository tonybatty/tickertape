import { expect, test } from "vitest";
import { isNumericValue, resolveChars, PLACEHOLDER } from "../../src/layout/chars.js";
import type { ResolvedChar } from "../../src/layout/chars.js";
import { makeFont } from "./fonts.js";

const font = makeFont();
const PATH = ["parts", 0];

function chars(text: string) {
  return resolveChars([{ text, bold: false }], font, PATH);
}
function printed(text: string): string {
  return chars(text)
    .items.map((i) => ("break" in i ? "|" : i.codePoint))
    .join("");
}

test("£, €, degree, accents and curly quotes are placed unchanged", () => {
  const text = "£5 €6 20° café \u2018a\u2019 \u201Cb\u201D";
  const { items, notes } = chars(text);
  expect(printed(text)).toBe(text);
  expect(notes).toEqual([]);
  expect(items.every((i) => "break" in i || !i.isPlaceholder)).toBe(true);
});

test("a surrogate pair counts as one cell", () => {
  const { items } = chars("a\u{1F600}b");
  expect(items).toHaveLength(3);
});

test("an Unsupported_Character becomes one placeholder and one note, counted in the source with Invisible_Characters", () => {
  const { items, notes } = chars("a\u00AD\u200Bb\u{1F600}c\u4E2D");
  expect(items.map((i) => (i as ResolvedChar).codePoint).join("")).toBe(`ab${PLACEHOLDER}c${PLACEHOLDER}`);
  expect(notes).toEqual([
    { kind: "unsupported-character", path: PATH, character: "\u{1F600}", position: 4 },
    { kind: "unsupported-character", path: PATH, character: "\u4E2D", position: 6 },
  ]);
});

test("positions run on across Styled_Runs", () => {
  const { notes } = resolveChars(
    [
      { text: "ab", bold: false },
      { text: "\u00AD\u4E2D", bold: true },
    ],
    font,
    PATH,
  );
  expect(notes[0]).toMatchObject({ position: 3 });
});

test.each(["\u00AD", "\u200B", "\u200C", "\u200D", "\u2060", "\uFEFF"])("Invisible_Character U+%#x is removed", (c) => {
  const { items, notes } = chars(`a${c}b`);
  expect(printed(`a${c}b`)).toBe("ab");
  expect(items).toHaveLength(2);
  expect(notes).toEqual([]);
});

test.each(["\n", "\r", "\u0085", "\u2028", "\u2029"])("Line_Break_Character %j becomes one break", (c) => {
  expect(printed(`a${c}b`)).toBe("a|b");
});

test("a CR LF pair is one break, also across Styled_Runs", () => {
  expect(printed("a\r\nb")).toBe("a|b");
  const split = resolveChars(
    [
      { text: "a\r", bold: false },
      { text: "\nb", bold: true },
    ],
    font,
    PATH,
  );
  expect(split.items.filter((i) => "break" in i)).toHaveLength(1);
  expect(printed("a\n\nb")).toBe("a||b");
  expect(printed("a\r\r")).toBe("a||");
});

test("each character keeps the bold flag of its run", () => {
  const { items } = resolveChars(
    [
      { text: "a", bold: false },
      { text: "b", bold: true },
    ],
    font,
    PATH,
  );
  expect(items.map((i) => (i as ResolvedChar).bold)).toEqual([false, true]);
});

test.each(["12", "-12.50", "£1,234.56", "€ 1 234,50", "45%", "+7", "1'000"])("%j is a Numeric_Value when whole", (s) => {
  expect(isNumericValue(s, true)).toBe(true);
});

test.each(["1,234.5", "£12", "-3%"])("%j is a Numeric_Value as a word", (s) => {
  expect(isNumericValue(s, false)).toBe(true);
});

test.each(["", "-", "£", "abc", "12a", "1 2x", "N/A", "3 apples"])("%j is not a Numeric_Value", (s) => {
  expect(isNumericValue(s, true)).toBe(false);
});

test("a space is allowed inside a whole value but not inside a word", () => {
  expect(isNumericValue("1 234", true)).toBe(true);
  expect(isNumericValue("1 234", false)).toBe(false);
});
