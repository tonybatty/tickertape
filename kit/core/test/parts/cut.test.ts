import { describe, expect, test } from "vitest";
import { cutDefinition } from "../../src/parts/cut.js";
import { buildRegistry } from "../../src/registry.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";

const registry = buildRegistry([cutDefinition]);
const doc = (part: Record<string, unknown>) => ({ version: CURRENT_VERSION, parts: [part] });
const cut = (extra: Record<string, unknown> = {}) => ({ name: "cut", ...extra });

function paths(input: unknown): unknown[][] {
  const result = validate(input, registry);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}

describe("cut Part", () => {
  test("accepts { name: 'cut' }", () => {
    expect(validate(doc(cut()), registry).ok).toBe(true);
  });

  test("rejects priority at the priority path", () => {
    expect(paths(doc(cut({ priority: 1 })))).toContainEqual(["parts", 0, "priority"]);
  });

  test("rejects variants at the variants path", () => {
    expect(paths(doc(cut({ variants: [cut()] })))).toContainEqual(["parts", 0, "variants"]);
  });

  test("rejects indent at the indent path", () => {
    expect(paths(doc(cut({ indent: 2 })))).toContainEqual(["parts", 0, "indent"]);
  });

  test("rejects any other key at that key's path", () => {
    expect(paths(doc(cut({ foo: 1 })))).toContainEqual(["parts", 0, "foo"]);
  });
});
