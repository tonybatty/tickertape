import { expect, test } from "vitest";
import { makeFont } from "./fonts.js";
import { layTable, normalize, rowText, run } from "./table.helpers.js";

const profile = normalize({
  paperWidth: 384,
  dotsPerMm: 8,
  cutterMm: 5,
  bandLimit: 256,
  printHeadWidth: 384,
  font: makeFont(),
}); // 32 columns of 12 dots

const lines = (table: unknown) => layTable(table, profile).rows.map((r) => rowText(r, 12));

test("a lone column whose minimum exceeds Columns is cut with the marker and a truncated note", () => {
  const table = { name: "table", columns: [{ minWidth: 40 }], rows: [[run("x".repeat(50))]] };
  const { rows, notes } = layTable(table, profile);
  expect(rows).toHaveLength(1);
  expect(rowText(rows[0]!, 12)).toBe("x".repeat(31) + "\u2026");
  expect(notes).toEqual([{ kind: "truncated", path: ["parts", 0, "rows", 0, 0], truncation: "text", removedCount: 19 }]);
});

test("a number one cell too wide takes the Overflow_Cut, one cell narrower stays whole", () => {
  const wide = layTable({ name: "table", columns: [{}], rows: [[run("1".repeat(33))]] }, profile);
  expect(rowText(wide.rows[0]!, 12)).toBe("1".repeat(31) + "\u2026");
  expect(wide.notes).toEqual([
    { kind: "truncated", path: ["parts", 0, "rows", 0, 0], truncation: "overflow", removedCount: 2 },
  ]);
  const fits = layTable({ name: "table", columns: [{}], rows: [[run("1".repeat(32))]] }, profile);
  expect(rowText(fits.rows[0]!, 12)).toBe("1".repeat(32));
  expect(fits.notes).toEqual([]);
});

test("columns without priority or minWidth default to 50 and 1: a tie drops the higher index first", () => {
  const cells = Array.from({ length: 40 }, (_c, i) => run(String.fromCharCode(97 + (i % 26))));
  const { notes } = layTable({ name: "table", columns: cells.map(() => ({})), rows: [cells] }, profile);
  const dropped = notes.filter((n) => n.kind === "column-dropped").map((n) => n["index"]);
  // 16 columns of one cell plus 15 one-cell gaps is 31 cells, the most that fits in 32 (Requirement 4.8).
  expect(dropped).toEqual(Array.from({ length: 24 }, (_c, i) => 39 - i));
});

test("header, body and footer rows come in that order and share one column set", () => {
  const out = lines({
    name: "table",
    columns: [{ minWidth: 10 }, { minWidth: 6 }],
    headerRows: [[run("Item", true), run("Price", true)]],
    rows: [[run("Tea"), run("2.50")]],
    footerRows: [[run("Total"), run("2.50")]],
  });
  expect(out).toEqual([
    "Item" + " ".repeat(22) + "Price ",
    "Tea" + " ".repeat(25) + "2.50".padStart(4),
    "Total" + " ".repeat(23) + "2.50".padStart(4),
  ].map((s) => s.replace(/^(.{26})(.*)$/, (_m, a: string, b: string) => a + b)));
});

test("a simple golden table: numbers widen their column and sit on the right", () => {
  const { rows, notes } = layTable(
    { name: "table", columns: [{}, { minWidth: 4 }], rows: [[run("Soup"), run("12.40")], [run("Bread"), run("3.00")]] },
    profile,
  );
  expect(rows.map((r) => rowText(r, 12))).toEqual([
    "Soup" + " ".repeat(23) + "12.40",
    "Bread" + " ".repeat(22) + " 3.00",
  ].map((s) => s));
  expect(notes).toEqual([]);
  expect(rows[0]!.items.map((i) => [i.x, i.width])).toEqual([
    [0, 324],
    [324, 60],
  ]);
});

test("neighbouring columns never touch: a one-cell gap sits between them (Requirement 4.8)", () => {
  const out = lines({
    name: "table",
    columns: [{ minWidth: 3 }, { minWidth: 5 }],
    headerRows: [[run("Qty", true), run("Price", true)]],
    rows: [[run("Ab"), run("Tea")]],
  });
  expect(out[0]!.startsWith("Qty Price")).toBe(true);
  expect(out[1]!.startsWith("Ab  Tea")).toBe(true);
});

test("a number in the left column keeps its gap from the next column", () => {
  const out = lines({
    name: "table",
    columns: [{ minWidth: 4 }, { minWidth: 4 }],
    rows: [[run("12.40"), run("Soup")]],
  });
  expect(out[0]!.startsWith("12.40 Soup")).toBe(true);
});

test("columns are dropped when the gaps would not fit (Requirement 4.2)", () => {
  // Two columns of 16 cells need 33 cells with the gap, and only 32 fit.
  const { notes } = layTable(
    { name: "table", columns: [{ minWidth: 16, priority: 10 }, { minWidth: 16, priority: 20 }], rows: [[run("a"), run("b")]] },
    profile,
  );
  expect(notes.filter((n) => n.kind === "column-dropped").map((n) => n["index"])).toEqual([0]);
});
