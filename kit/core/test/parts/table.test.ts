import { describe, expect, test } from "vitest";
import { tableDefinition } from "../../src/parts/table.js";
import { buildRegistry } from "../../src/registry.js";
import { DEFAULT_LIMITS } from "../../src/limits.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";

const registry = buildRegistry([tableDefinition]);
const cell = (value = "a") => [{ text: value, bold: false }];
const table = (extra: Record<string, unknown> = {}) => ({
  name: "table",
  columns: [{}],
  rows: [[cell()]],
  ...extra,
});
const doc = (part: Record<string, unknown>) => ({ version: CURRENT_VERSION, parts: [part] });
const T = ["parts", 0];

function paths(part: Record<string, unknown>): unknown[][] {
  const result = validate(doc(part), registry);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}
const ok = (part: Record<string, unknown>) => validate(doc(part), registry).ok;

describe("table Part", () => {
  test("accepts a minimal table and one with header and footer rows", () => {
    expect(ok(table())).toBe(true);
    expect(
      ok(table({ headerRows: [[cell("h")]], footerRows: [[cell("f")]], columns: [{ priority: 10, minWidth: 3 }] })),
    ).toBe(true);
  });

  test("columns is required and non-empty", () => {
    expect(paths({ name: "table", rows: [[cell()]] })).toContainEqual(T); // a missing option is reported at the Part
    expect(paths(table({ columns: [] }))).toContainEqual([...T, "columns"]);
  });

  test("priority outside the range or fractional gives an error at its path", () => {
    const p = [...T, "columns", 0, "priority"];
    expect(paths(table({ columns: [{ priority: DEFAULT_LIMITS.priorityRange.max + 1 }] }))).toContainEqual(p);
    expect(paths(table({ columns: [{ priority: DEFAULT_LIMITS.priorityRange.min - 1 }] }))).toContainEqual(p);
    expect(paths(table({ columns: [{ priority: 1.5 }] }))).toContainEqual(p);
    expect(ok(table({ columns: [{ priority: DEFAULT_LIMITS.priorityRange.max }] }))).toBe(true);
  });

  test("minWidth must be a positive integer within maxTextLength", () => {
    const p = [...T, "columns", 0, "minWidth"];
    for (const bad of [0, -1, 1.5, DEFAULT_LIMITS.maxTextLength + 1]) {
      expect(paths(table({ columns: [{ minWidth: bad }] }))).toContainEqual(p);
    }
    expect(ok(table({ columns: [{ minWidth: DEFAULT_LIMITS.maxTextLength }] }))).toBe(true);
  });

  test("columns beyond maxTableColumns error at the first extra column", () => {
    const max = DEFAULT_LIMITS.maxTableColumns;
    expect(ok(table({ columns: Array.from({ length: max }, () => ({})) }))).toBe(true);
    const found = paths(table({ columns: Array.from({ length: max + 2 }, () => ({})) }));
    expect(found).toContainEqual([...T, "columns", max]);
    expect(found).not.toContainEqual([...T, "columns"]);
  });

  test("rows is required", () => {
    expect(paths({ name: "table", columns: [{}] })).toContainEqual(T); // a missing option is reported at the Part
  });

  test("empty rows, headerRows and footerRows each error at their own path", () => {
    expect(paths(table({ rows: [] }))).toContainEqual([...T, "rows"]);
    expect(paths(table({ headerRows: [] }))).toContainEqual([...T, "headerRows"]);
    expect(paths(table({ footerRows: [] }))).toContainEqual([...T, "footerRows"]);
  });

  test("a row with no cells errors at the row's path", () => {
    expect(paths(table({ rows: [[cell()], []] }))).toContainEqual([...T, "rows", 1]);
    expect(paths(table({ headerRows: [[]] }))).toContainEqual([...T, "headerRows", 0]);
  });

  test("rows with more or fewer cells than columns are accepted", () => {
    expect(ok(table({ columns: [{}, {}], rows: [[cell()], [cell(), cell(), cell()]] }))).toBe(true);
  });

  test("a cell of a single space is accepted", () => {
    expect(ok(table({ rows: [[cell(" ")]] }))).toBe(true);
  });

  test("cells must be Styled_Text", () => {
    expect(paths(table({ rows: [["plain"]] }))).toContainEqual([...T, "rows", 0, 0]);
    expect(paths(table({ rows: [[[{ text: "", bold: false }]]] }))).not.toEqual([]);
  });

  test("indent is accepted", () => {
    expect(ok(table({ indent: 2 }))).toBe(true);
  });

  test("declares the column defaults from design.md", () => {
    const columns = tableDefinition.options.find((o) => o.name === "columns");
    expect(columns?.kind).toEqual({
      kind: "tableColumns",
      columnDefaults: { priority: 50, minWidth: 1 },
    });
  });
});
