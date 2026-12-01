import { describe, expect, test } from "vitest";
import type { PartDefinition } from "../../src/definition.js";
import { groupDefinition } from "../../src/parts/group.js";
import { buildRegistry } from "../../src/registry.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";

const leaf: PartDefinition = {
  name: "leaf",
  description: "Test-local leaf Part.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [
    { name: "n", kind: { kind: "number", min: 0 }, required: true, description: "A number." },
  ],
};
const registry = buildRegistry([groupDefinition, leaf]);
const doc = (part: Record<string, unknown>) => ({ version: CURRENT_VERSION, parts: [part] });
const group = (children: unknown, extra: Record<string, unknown> = {}) => ({
  name: "group",
  children,
  ...extra,
});
const l = (n: unknown = 1) => ({ name: "leaf", n });

function paths(input: unknown): unknown[][] {
  const result = validate(input, registry);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}

describe("group Part", () => {
  test("accepts child Parts", () => {
    expect(validate(doc(group([l(), l(2)])), registry).ok).toBe(true);
  });

  test("rejects an empty children list at the group's path", () => {
    expect(paths(doc(group([])))).toContainEqual(["parts", 0]);
  });

  test("requires children", () => {
    expect(validate(doc({ name: "group" }), registry).ok).toBe(false);
  });

  test("accepts nested groups", () => {
    expect(validate(doc(group([group([l()])])), registry).ok).toBe(true);
  });

  test("reports an invalid grandchild at its full path", () => {
    expect(paths(doc(group([l(), group([l(), l("x")])])))).toContainEqual([
      "parts", 0, "children", 1, "children", 1, "n",
    ]);
  });

  test("rejects an empty nested group at the nested path", () => {
    expect(paths(doc(group([group([])])))).toContainEqual(["parts", 0, "children", 0]);
  });

  test("accepts indent", () => {
    expect(validate(doc(group([l()], { indent: 2 })), registry).ok).toBe(true);
    expect(paths(doc(group([l()], { indent: -1 })))).toContainEqual(["parts", 0, "indent"]);
  });
});
