import { describe, expect, test } from "vitest";
import type { PartDefinition } from "../src/definition.js";
import { standardPartDefinitions, standardRegistry } from "../src/parts/index.js";
import { buildRegistry } from "../src/registry.js";
import { validate } from "../src/validate/index.js";
import { CURRENT_VERSION } from "../src/version.js";

const doc = (...parts: unknown[]) => ({ version: CURRENT_VERSION, parts });
const text = (value = "hi") => [{ text: value, bold: false }];
const line = (extra: Record<string, unknown> = {}) => ({ name: "textLine", text: text(), ...extra });
const item = (extra: Record<string, unknown> = {}) => ({ name: "listItem", text: text(), ...extra });

function errorPaths(input: unknown, registry = standardRegistry): unknown[][] {
  const result = validate(input, registry);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}

describe("standard registry", () => {
  test("holds exactly the ten Parts of Requirement 14.1", () => {
    expect([...standardRegistry.names].sort()).toEqual(
      ["bar", "blankLine", "cut", "group", "image", "list", "listItem", "qrCode", "table", "textLine"].sort(),
    );
    expect(standardRegistry.names).toHaveLength(10);
  });

  test("every definition except cut carries priority and variants", () => {
    for (const definition of standardRegistry.definitions.values()) {
      const names = definition.options.map((o) => o.name);
      if (definition.name === "cut") {
        expect(names).not.toContain("priority");
        expect(names).not.toContain("variants");
      } else {
        expect(names).toContain("priority");
        expect(names).toContain("variants");
      }
    }
  });

  test("accepts a document that uses every Part", () => {
    const result = validate(
      doc(
        line(),
        { name: "blankLine" },
        { name: "bar", value: -3 },
        { name: "group", children: [line()] },
        { name: "list", items: [item({ children: [line()] })] },
        { name: "table", columns: [{}], rows: [[text()]] },
        { name: "qrCode", data: "x" },
        { name: "cut" },
      ),
      standardRegistry,
    );
    expect(result.ok).toBe(true);
  });

  test("a listItem outside a list is rejected at every position", () => {
    expect(errorPaths(doc(item()))).toContainEqual(["parts", 0]);
    expect(errorPaths(doc({ name: "group", children: [item()] }))).toContainEqual([
      "parts",
      0,
      "children",
      0,
    ]);
    expect(errorPaths(doc(line({ variants: [item()] })))).toContainEqual([
      "parts",
      0,
      "variants",
      0,
    ]);
  });

  test("a non-listItem Part inside list items is rejected", () => {
    expect(errorPaths(doc({ name: "list", items: [line()] })).length).toBeGreaterThan(0);
  });

  test("an unregistered name is rejected at the top level, in a group, in a listItem and in a Variant", () => {
    const custom = { name: "myCustom" };
    expect(errorPaths(doc(custom))).toContainEqual(["parts", 0]);
    expect(errorPaths(doc({ name: "group", children: [custom] }))).toContainEqual([
      "parts",
      0,
      "children",
      0,
    ]);
    expect(
      errorPaths(doc({ name: "list", items: [item({ children: [custom] })] })),
    ).toContainEqual(["parts", 0, "items", 0, "children", 0]);
    expect(errorPaths(doc(line({ variants: [custom] })))).toContainEqual([
      "parts",
      0,
      "variants",
      0,
    ]);
  });

  test("Part rules apply inside groups, list items and Variants", () => {
    const bad = { name: "bar", value: Number.POSITIVE_INFINITY };
    const unknownOption = line({ bogus: 1 });
    for (const wrap of [
      (p: unknown) => ({ name: "group", children: [p] }),
      (p: unknown) => ({ name: "list", items: [item({ children: [p] })] }),
      (p: unknown) => line({ variants: [p] }),
    ]) {
      for (const p of [bad, unknownOption, { name: "cut", priority: 1 }]) {
        expect(validate(doc(wrap(p)), standardRegistry).ok).toBe(false);
      }
    }
    // A Variant has the same name as its parent.
    expect(validate(doc(line({ variants: [{ name: "blankLine" }] })), standardRegistry).ok).toBe(
      false,
    );
  });

  test("a test-local definition added to the standard definitions is accepted with no other edits", () => {
    const local: PartDefinition = {
      name: "stamp",
      description: "Test-local Part.",
      isContainer: false,
      allowsPriorityAndVariants: true,
      options: [
        { name: "label", kind: { kind: "string", nonEmpty: true }, required: true, description: "l" },
      ],
    };
    const registry = buildRegistry([...standardPartDefinitions, local]);
    const stamp = { name: "stamp", label: "x" };
    expect(validate(doc(stamp, { name: "group", children: [stamp] }), registry).ok).toBe(true);
    expect(validate(doc(stamp), standardRegistry).ok).toBe(false);
  });
});
