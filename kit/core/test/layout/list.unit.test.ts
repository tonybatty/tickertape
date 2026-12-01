import { expect, test } from "vitest";
import { createContext, layoutParts, rootMetrics } from "../../src/layout/parts.js";
import { validateProfile } from "../../src/layout/profile.js";
import type { Part } from "../../src/types.js";
import { makeFont } from "./fonts.js";

function profileOf(paperWidth: number, cellWidth = 12) {
  const checked = validateProfile({
    paperWidth,
    dotsPerMm: 8,
    cutterMm: 5,
    bandLimit: 256,
    printHeadWidth: paperWidth,
    font: { ...makeFont(), cellWidth },
  });
  if (!checked.ok) throw new Error(checked.message);
  return checked.profile; // cells of 12 dots, line height 24
}

function lay(parts: unknown[], cellWidth = 12) {
  const profile = profileOf(384, cellWidth);
  return layoutParts(parts as Part[], "parts", rootMetrics(profile), createContext(profile));
}

const items = (n: number, text = "item") =>
  Array.from({ length: n }, () => ({ name: "listItem", text: [{ text }] }));

test("numbered markers keep their width from item 9 to item 10", () => {
  const result = lay([{ name: "list", markerStyle: "numbered", items: items(10) }]);
  const markers = result.rows.map((r) => r.items[0]!);
  expect(markers[8]).toMatchObject({ text: "9.", x: 12, width: 24 });
  expect(markers[9]).toMatchObject({ text: "10.", x: 0, width: 36 });
  // Text of every item starts after the three-cell marker width and a one-cell gap.
  expect(new Set(result.rows.map((r) => r.items[1]!.x))).toEqual(new Set([48]));
});

test("a bullet list uses a hyphen and a hanging indent", () => {
  const long = "alpha beta gamma delta epsilon zeta eta theta iota kappa";
  const result = lay([{ name: "list", items: items(1, long) }]);
  expect(result.rows.length).toBeGreaterThan(1);
  expect(result.rows[0]!.items[0]).toMatchObject({ text: "-", x: 0, width: 12 });
  for (const row of result.rows) expect(row.items.at(-1)!.x).toBe(24);
  expect(result.rows[1]!.items[0]!.x).toBe(24);
});

test("an indent shifts the markers and the text", () => {
  const result = lay([{ name: "list", indent: 2, items: items(1) }]);
  expect(result.rows[0]!.items[0]).toMatchObject({ text: "-", x: 24 });
  expect(result.rows[0]!.items[1]!.x).toBe(48);
});

test("a listItem with children puts them under the item text", () => {
  const result = lay([
    { name: "list", items: [{ name: "listItem", text: [{ text: "a" }], children: [{ name: "textLine", text: [{ text: "child" }] }] }] },
  ]);
  expect(result.rows).toHaveLength(2);
  expect(result.rows[1]!.items[0]).toMatchObject({ text: "child", x: 24 });
  expect(result.spans.map((s) => s.path.join("/"))).toContain("parts/0/items/0/children/0");
});

test("a marker that leaves under one cell is cut and reported", () => {
  // Cells of 96 dots give 4 columns. The marker "100." is 4 cells, so no cell would be left for text.
  const result = lay([{ name: "list", markerStyle: "numbered", items: items(100) }], 96);
  expect(result.notes.some((n) => n.kind === "truncated")).toBe(true);
  for (const row of result.rows) for (const it of row.items) expect(it.x + it.width).toBeLessThanOrEqual(384);
});

test("a bullet and a number each get a one-cell gap before the item text", () => {
  const bullet = lay([{ name: "list", items: items(1, "tea") }]);
  const numbered = lay([{ name: "list", markerStyle: "numbered", items: items(1, "tea") }]);
  const line = (row: { items: readonly { x: number; text?: string }[] }) =>
    row.items.reduce((out, it) => out.padEnd(it.x / 12) + (it.text ?? ""), "");
  expect(line(bullet.rows[0]!)).toBe("- tea");
  expect(line(numbered.rows[0]!)).toBe("1. tea");
});

test("on paper with room for only a marker and one text cell, the gap goes first", () => {
  // Cells of 192 dots give 2 columns: a one-cell marker and a one-cell text, with no gap.
  const result = lay([{ name: "list", items: items(1, "t") }], 192);
  const [marker, text] = result.rows[0]!.items;
  expect(marker).toMatchObject({ text: "-", x: 0 });
  expect(text!.x).toBe(192);
  expect(result.notes).toEqual([]);
});
