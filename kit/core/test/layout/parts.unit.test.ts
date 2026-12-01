import { expect, test } from "vitest";
import { createContext, layoutParts, rootMetrics } from "../../src/layout/parts.js";
import { validateProfile } from "../../src/layout/profile.js";
import type { Part } from "../../src/types.js";
import { makeFont } from "./fonts.js";

const checked = validateProfile({
  paperWidth: 384,
  dotsPerMm: 8,
  cutterMm: 5,
  bandLimit: 256,
  printHeadWidth: 384,
  font: makeFont(),
});
if (!checked.ok) throw new Error(checked.message);
const profile = checked.profile; // 32 columns of 12 dots, line height 24, cut height 40

function lay(parts: unknown[]) {
  return layoutParts(parts as Part[], "parts", rootMetrics(profile), createContext(profile));
}

test("a textLine with mixed bold gives one text item for each same-bold span", () => {
  const { rows, spans } = lay([
    { name: "textLine", text: [{ text: "ab", bold: false }, { text: "cd", bold: true }, { text: "e", bold: false }] },
  ]);
  expect(rows).toHaveLength(1);
  expect(rows[0]!.height).toBe(24);
  expect(rows[0]!.items).toEqual([
    { kind: "text", x: 0, y: 0, width: 24, height: 24, bold: false, text: "ab" },
    { kind: "text", x: 24, y: 0, width: 24, height: 24, bold: true, text: "cd" },
    { kind: "text", x: 48, y: 0, width: 12, height: 24, bold: false, text: "e" },
  ]);
  expect(spans).toEqual([{ path: ["parts", 0], firstRow: 0, rowCount: 1 }]);
});

test("a long textLine wraps and never places items past columns * cellWidth", () => {
  const { rows } = lay([{ name: "textLine", text: [{ text: "word ".repeat(20).trim(), bold: false }] }]);
  expect(rows.length).toBeGreaterThan(1);
  for (const row of rows) for (const item of row.items) expect(item.x + item.width).toBeLessThanOrEqual(32 * 12);
});

test("a blankLine is one empty Row of one font line", () => {
  const { rows, spans } = lay([{ name: "blankLine" }]);
  expect(rows).toEqual([{ height: 24, items: [], isCut: false }]);
  expect(spans).toHaveLength(1);
});

test("an indented group shifts its children and reports a span for itself and each child", () => {
  const { rows, spans } = lay([
    { name: "group", indent: 3, children: [{ name: "textLine", text: [{ text: "x", bold: false }] }, { name: "blankLine" }] },
  ]);
  expect(rows).toHaveLength(2);
  expect(rows[0]!.items[0]!.x).toBe(36);
  expect(spans).toEqual([
    { path: ["parts", 0], firstRow: 0, rowCount: 2 },
    { path: ["parts", 0, "children", 0], firstRow: 0, rowCount: 1 },
    { path: ["parts", 0, "children", 1], firstRow: 1, rowCount: 1 },
  ]);
});

test("an indent that leaves less than one cell is cut back and reported", () => {
  const { rows, notes } = lay([{ name: "textLine", indent: 500, text: [{ text: "x", bold: false }] }]);
  expect(rows[0]!.items[0]!.x).toBe(384 - 12);
  expect(notes).toEqual([
    { kind: "truncated", path: ["parts", 0], truncation: "indent", requested: 6000, applied: 372 },
  ]);
});

test("a Bar_Run with negative values puts the zero axis at half the width", () => {
  const { rows } = lay([
    { name: "bar", value: -50 },
    { name: "bar", value: 100 },
    { name: "bar", value: 25 },
  ]);
  expect(rows.map((r) => r.items[0])).toEqual([
    { kind: "bar", x: 192 - 96, y: 0, width: 96, height: 24, value: -50 },
    { kind: "bar", x: 192, y: 0, width: 192, height: 24, value: 100 },
    { kind: "bar", x: 192, y: 0, width: 48, height: 24, value: 25 },
  ]);
});

test("a Bar_Run of zeros has zero-width bars and bars with another indent form another run", () => {
  const zeros = lay([{ name: "bar", value: 0 }, { name: "bar", value: 0 }]);
  expect(zeros.rows.map((r) => r.items[0]!.width)).toEqual([0, 0]);
  const split = lay([
    { name: "bar", value: 10 },
    { name: "bar", value: 20, indent: 2 },
  ]);
  // Different indents, so each bar is the largest of its own run.
  expect(split.rows[0]!.items[0]!.width).toBe(384);
  expect(split.rows[1]!.items[0]).toMatchObject({ x: 24, width: 360 });
});

test("a cut that is first, repeated and inside a group gets a full-width feed Row each time", () => {
  const { rows, spans } = lay([
    { name: "cut" },
    { name: "cut" },
    { name: "group", indent: 5, children: [{ name: "cut" }] },
  ]);
  expect(rows).toHaveLength(3);
  for (const row of rows) {
    expect(row.isCut).toBe(true);
    expect(row.height).toBe(40);
    expect(row.items).toEqual([{ kind: "cut", x: 0, y: 0, width: 384, height: 40 }]);
  }
  expect(spans.map((s) => s.path)).toEqual([
    ["parts", 0],
    ["parts", 1],
    ["parts", 2],
    ["parts", 2, "children", 0],
  ]);
});
