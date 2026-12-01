import { describe, expect, test } from "vitest";
import { DEFAULT_LIMITS } from "../src/limits.js";
import { standardRegistry } from "../src/parts/index.js";
import { validate } from "../src/validate/index.js";
import { CURRENT_VERSION } from "../src/version.js";

const doc = (parts: unknown[]) => ({ version: CURRENT_VERSION, parts });
const text = (value = "hi") => [{ text: value, bold: false }];
const blank = () => ({ name: "blankLine" });
const spaces = () => ({ name: "textLine", text: [{ text: " ", bold: false }, { text: "\t", bold: true }] });
const word = () => ({ name: "textLine", text: text() });
const MAX_BLANK = DEFAULT_LIMITS.maxConsecutiveBlankLines;

function errorPaths(input: unknown): unknown[][] {
  const result = validate(input, standardRegistry);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}

describe("blank-line runs", () => {
  test("exactly the limit is accepted", () => {
    expect(validate(doc(Array.from({ length: MAX_BLANK }, blank)), standardRegistry).ok).toBe(true);
  });

  test("one more gives an error at the first line beyond the limit", () => {
    const parts = Array.from({ length: MAX_BLANK + 1 }, blank);
    expect(errorPaths(doc(parts))).toEqual([["parts", MAX_BLANK]]);
  });

  test("whitespace-only textLines count, mixed with blankLines", () => {
    const parts = Array.from({ length: MAX_BLANK + 1 }, (_, i) => (i % 2 ? spaces() : blank()));
    expect(errorPaths(doc(parts))).toEqual([["parts", MAX_BLANK]]);
  });

  test("a line with content breaks the run", () => {
    const parts = [
      ...Array.from({ length: MAX_BLANK }, blank),
      word(),
      ...Array.from({ length: MAX_BLANK }, blank),
    ];
    expect(validate(doc(parts), standardRegistry).ok).toBe(true);
  });

  test("runs are counted per sibling list", () => {
    const run = (n: number) => Array.from({ length: n }, blank);
    const inGroup = { name: "group", children: run(MAX_BLANK + 1) };
    expect(errorPaths(doc([...run(MAX_BLANK), inGroup]))).toEqual([
      ["parts", MAX_BLANK, "children", MAX_BLANK],
    ]);
    // Blank lines in different lists do not add up.
    const split = { name: "group", children: run(MAX_BLANK) };
    expect(validate(doc([...run(MAX_BLANK), split]), standardRegistry).ok).toBe(true);
  });

  test("custom Limits are used", () => {
    const result = validate(doc([blank(), blank(), blank()]), standardRegistry, {
      maxConsecutiveBlankLines: 2,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]?.path).toEqual(["parts", 2]);
  });
});

describe("table cell count", () => {
  const cell = () => text("a");
  const table = (rows: unknown[], extra: Record<string, unknown> = {}) => ({
    name: "table",
    columns: [{}],
    rows,
    ...extra,
  });
  const row = (n: number) => Array.from({ length: n }, cell);
  const limits = { maxTableCells: 10 };
  const run = (part: unknown) => validate(doc([part]), standardRegistry, limits);

  test("exactly the limit across header, body and footer is accepted", () => {
    expect(run(table([row(4)], { headerRows: [row(3)], footerRows: [row(3)] })).ok).toBe(true);
  });

  test("one more gives an error at the first cell beyond the limit", () => {
    const result = run(table([row(4)], { headerRows: [row(3)], footerRows: [row(4)] }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((e) => e.path)).toEqual([["parts", 0, "footerRows", 0, 3]]);
    }
  });

  test("cells are counted in header, body, footer order", () => {
    const result = run(table([row(6)], { headerRows: [row(5)] }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]?.path).toEqual(["parts", 0, "rows", 0, 5]);
  });

  test("the default limit applies", () => {
    const rows = Array.from({ length: DEFAULT_LIMITS.maxTableCells + 1 }, () => row(1));
    const result = validate(doc([table(rows)]), standardRegistry);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]?.path).toEqual(["parts", 0, "rows", DEFAULT_LIMITS.maxTableCells, 0]);
    }
  });
});

describe("maxParts", () => {
  test("cut Parts count toward maxParts", () => {
    const cuts = (n: number) => Array.from({ length: n }, () => ({ name: "cut" }));
    expect(validate(doc(cuts(DEFAULT_LIMITS.maxParts)), standardRegistry).ok).toBe(true);
    const result = validate(doc(cuts(DEFAULT_LIMITS.maxParts + 1)), standardRegistry);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]?.path).toEqual(["parts", DEFAULT_LIMITS.maxParts]);
  });
});
