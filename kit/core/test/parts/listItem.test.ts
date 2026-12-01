import { describe, expect, test } from "vitest";
import type { PartDefinition } from "../../src/definition.js";
import { listItemDefinition } from "../../src/parts/listItem.js";
import { textLineDefinition } from "../../src/parts/textLine.js";
import { buildRegistry } from "../../src/registry.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";

// Test-local holder: stands in for `list` so a listItem has somewhere valid to live.
const holderDefinition: PartDefinition = {
  name: "holder",
  description: "Test-only Part that holds listItems.",
  isContainer: true,
  allowsPriorityAndVariants: false,
  options: [
    {
      name: "listItems",
      kind: { kind: "listItems" },
      required: true,
      description: "listItems.",
    },
  ],
};
// Test-local leaf: a Part with no options, to use as a child.
const leafDefinition: PartDefinition = {
  name: "leaf",
  description: "Test-only leaf Part.",
  isContainer: false,
  allowsPriorityAndVariants: false,
  options: [],
};

const registry = buildRegistry([holderDefinition, listItemDefinition, leafDefinition]);
const text = (value = "hi") => [{ text: value, bold: false }];
const item = (extra: Record<string, unknown> = {}) => ({ name: "listItem", text: text(), ...extra });
const doc = (listItem: Record<string, unknown>) => ({
  version: CURRENT_VERSION,
  parts: [{ name: "holder", listItems: [listItem] }],
});
const ITEM_PATH = ["parts", 0, "listItems", 0];

function paths(input: unknown): unknown[][] {
  const result = validate(input, registry);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}

describe("listItem Part", () => {
  test("accepts a listItem with Styled_Text", () => {
    expect(validate(doc(item()), registry).ok).toBe(true);
  });

  test("a listItem with no text gives an error at the item's path", () => {
    expect(paths(doc({ name: "listItem" }))).toContainEqual(ITEM_PATH);
  });

  test("rejects a plain string for text at the text path", () => {
    expect(paths(doc(item({ text: "hi" })))).toContainEqual([...ITEM_PATH, "text"]);
  });

  test("accepts optional children, and an empty children list", () => {
    expect(validate(doc(item({ children: [{ name: "leaf" }] })), registry).ok).toBe(true);
    expect(validate(doc(item({ children: [] })), registry).ok).toBe(true);
  });

  test("reports an invalid child at its full path", () => {
    expect(paths(doc(item({ children: [{ name: "leaf", extra: 1 }] })))).toContainEqual([
      ...ITEM_PATH,
      "children",
      0,
      "extra",
    ]);
  });

  test("rejects a nested listItem in children", () => {
    expect(validate(doc(item({ children: [item()] })), registry).ok).toBe(false);
  });

  test("rejects indent at the indent path", () => {
    expect(paths(doc(item({ indent: 1 })))).toContainEqual([...ITEM_PATH, "indent"]);
  });

  test("rejects a listItem at the top level", () => {
    const top = { version: CURRENT_VERSION, parts: [item()] };
    expect(validate(top, registry).ok).toBe(false);
  });

  test("works alongside other registered Parts", () => {
    const other = buildRegistry([holderDefinition, listItemDefinition, textLineDefinition]);
    const input = doc(item({ children: [{ name: "textLine", text: text() }] }));
    expect(validate(input, other).ok).toBe(true);
  });
});
