import { expect, test } from "vitest";
import { shapeText } from "../../src/layout/text.js";
import { makeFont } from "./fonts.js";

const font = makeFont();
const PATH = ["parts", 2];

function shape(text: string, columns: number, isNumeric = false) {
  const { lines, notes } = shapeText([{ text, bold: false }], columns, font, isNumeric, PATH);
  return { lines: lines.map((l) => l.chars.map((c) => c.codePoint).join("")), notes, raw: lines };
}

test("a word with interior punctuation breaks after the punctuation", () => {
  expect(shape("alpha-beta.gamma", 8).lines).toEqual(["alpha-", "beta.", "gamma"]);
});

test("a long word with no punctuation breaks at the column count", () => {
  expect(shape("abcdefghij", 4).lines).toEqual(["abcd", "efgh", "ij"]);
});

test("a break drops the space it falls on", () => {
  expect(shape("one two three", 7).lines).toEqual(["one two", "three"]);
});

test("text made only of Invisible_Characters is one empty Row", () => {
  const { lines, notes } = shape("\u00AD\u200B\uFEFF", 10);
  expect(lines).toEqual([""]);
  expect(notes).toEqual([]);
});

test("two breaks in a row leave one empty Row between", () => {
  expect(shape("a\n\nb", 10).lines).toEqual(["a", "", "b"]);
});

test("a trailing break adds no Row", () => {
  expect(shape("a\n", 10).lines).toEqual(["a"]);
  expect(shape("a\r\n", 10).lines).toEqual(["a"]);
});

test("a Numeric_Value of exactly `columns` characters is kept whole", () => {
  const { lines, notes, raw } = shape("1234567", 7);
  expect(lines).toEqual(["1234567"]);
  expect(notes).toEqual([]);
  expect(raw[0]!.truncated).toBe(false);
});

test("a Numeric_Value of `columns + 1` characters gets the Overflow_Cut and a note", () => {
  const { lines, notes, raw } = shape("12345678", 7);
  expect(lines).toEqual(["123456\u2026"]);
  expect(raw[0]!.truncated).toBe(true);
  expect(notes).toEqual([{ kind: "truncated", path: PATH, truncation: "overflow", removedCount: 2 }]);
});

test("a Numeric_Value word inside wrapped text is cut, not split", () => {
  const { lines, notes } = shape("total 1234567890 due", 8);
  expect(lines).toEqual(["total", "1234567\u2026", "due"]);
  expect(notes).toHaveLength(1);
});

test("a number with spaces is one whole value and is never wrapped", () => {
  expect(shape("£1 234 567", 6).lines).toEqual(["£1 23\u2026"]);
});

test("the caller can mark the whole text as numeric", () => {
  expect(shape("12345678", 5, true).lines).toEqual(["1234\u2026"]);
});

test("unsupported characters keep their cell and note", () => {
  const { lines, notes } = shape("a\u{1F600}b", 10);
  expect(lines).toEqual(["a?b"]);
  expect(notes).toHaveLength(1);
});
