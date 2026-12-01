import { describe, expect, test } from "vitest";
import type { PartDefinition } from "../../src/definition.js";
import { listDefinition } from "../../src/parts/list.js";
import { listItemDefinition } from "../../src/parts/listItem.js";
import { buildRegistry } from "../../src/registry.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";

const leafDefinition: PartDefinition = {
  name: "leaf",
  description: "Test-only leaf Part.",
  isContainer: false,
  allowsPriorityAndVariants: false,
  options: [],
};
const registry = buildRegistry([listDefinition, listItemDefinition, leafDefinition]);
const text = [{ text: "hi", bold: false }];
const item = (extra: Record<string, unknown> = {}) => ({ name: "listItem", text, ...extra });
const list = (extra: Record<string, unknown> = {}) => ({ name: "list", items: [item()], ...extra });
const doc = (...parts: unknown[]) => ({ version: CURRENT_VERSION, parts });

function paths(input: unknown): unknown[][] {
  const result = validate(input, registry);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}

describe("list Part", () => {
  test("accepts a list with one listItem", () => {
    expect(validate(doc(list()), registry).ok).toBe(true);
  });

  test("rejects empty items at the items path", () => {
    expect(paths(doc(list({ items: [] })))).toContainEqual(["parts", 0, "items"]);
  });

  test("rejects missing items", () => {
    expect(validate(doc({ name: "list" }), registry).ok).toBe(false);
  });

  test("a non-listItem in items gives an error at that Part's path", () => {
    expect(paths(doc(list({ items: [item(), { name: "leaf" }] })))).toContainEqual([
      "parts",
      0,
      "items",
      1,
    ]);
  });

  test("a listItem at the top level is an error at its path", () => {
    expect(paths(doc(item()))).toContainEqual(["parts", 0]);
  });

  test("a listItem in a listItem's children is an error at its path", () => {
    const input = doc(list({ items: [item({ children: [item()] })] }));
    expect(paths(input)).toContainEqual(["parts", 0, "items", 0, "children", 0]);
  });

  test("accepts markerStyle numbered and bullet, and omitted", () => {
    expect(validate(doc(list({ markerStyle: "numbered" })), registry).ok).toBe(true);
    expect(validate(doc(list({ markerStyle: "bullet" })), registry).ok).toBe(true);
    expect(validate(doc(list()), registry).ok).toBe(true);
  });

  test("rejects another markerStyle at its path", () => {
    expect(paths(doc(list({ markerStyle: "dash" })))).toContainEqual(["parts", 0, "markerStyle"]);
  });

  test("defaults markerStyle to bullet in the definition", () => {
    const option = listDefinition.options.find((o) => o.name === "markerStyle");
    expect(option?.default).toBe("bullet");
  });

  test("accepts indent", () => {
    expect(validate(doc(list({ indent: 2 })), registry).ok).toBe(true);
  });

  test("accepts listItems with children", () => {
    const input = doc(list({ items: [item({ children: [{ name: "leaf" }] })] }));
    expect(validate(input, registry).ok).toBe(true);
  });
});
