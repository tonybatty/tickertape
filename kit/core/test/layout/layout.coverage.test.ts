import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import { PART_LAYOUTERS } from "../../src/layout/parts.js";
import { standardRegistry } from "../../src/parts/index.js";
import type { ReceiptDocument } from "../../src/types.js";
import { profileOf } from "./layout.helpers.js";

// Feature: receipt-layout, Property 34: Every registered Part produces something on the page

const run = [{ text: "x", bold: false }];
const item = { name: "listItem", text: run };

/** A valid document and the Path of the Part, for every registered name. */
const samples: Record<string, { parts: unknown[]; path: (string | number)[] }> = {
  textLine: { parts: [{ name: "textLine", text: run }], path: ["parts", 0] },
  blankLine: { parts: [{ name: "blankLine" }], path: ["parts", 0] },
  bar: { parts: [{ name: "bar", value: 5 }], path: ["parts", 0] },
  image: { parts: [{ name: "image", image: { data: "AAAA", width: 8, height: 8, byteSize: 3 } }], path: ["parts", 0] },
  group: { parts: [{ name: "group", children: [{ name: "textLine", text: run }] }], path: ["parts", 0] },
  list: { parts: [{ name: "list", items: [item] }], path: ["parts", 0] },
  listItem: { parts: [{ name: "list", items: [item] }], path: ["parts", 0, "items", 0] },
  table: { parts: [{ name: "table", columns: [{}], rows: [[run]] }], path: ["parts", 0] },
  qrCode: { parts: [{ name: "qrCode", data: "hello" }], path: ["parts", 0] },
  cut: { parts: [{ name: "cut" }], path: ["parts", 0] },
};

test("the dispatch keys equal the registered names, and every name has a sample", () => {
  expect(Object.keys(PART_LAYOUTERS).sort()).toEqual([...standardRegistry.names].sort());
  expect(Object.keys(samples).sort()).toEqual([...standardRegistry.names].sort());
});

test.each([...standardRegistry.names])("Property 34: a %s Part produces a Row, a Part_Span and an item", (name) => {
  const sample = samples[name]!;
  const result = layout({ version: 1, parts: sample.parts } as unknown as ReceiptDocument, profileOf(384));
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  const { page } = result;
  expect(page.plainText.split("\n").length).toBeGreaterThanOrEqual(1);
  expect(page.partSpans.some((span) => JSON.stringify(span.path) === JSON.stringify(sample.path) && span.rowCount >= 1)).toBe(true);
  if (name !== "blankLine") expect(page.placedItems.length).toBeGreaterThanOrEqual(1);
});
