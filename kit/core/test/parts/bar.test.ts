import { describe, expect, test } from "vitest";
import { BAR_MAX, BAR_MIN, barDefinition } from "../../src/parts/bar.js";
import { buildRegistry } from "../../src/registry.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";

const registry = buildRegistry([barDefinition]);
const doc = (part: Record<string, unknown>) => ({ version: CURRENT_VERSION, parts: [part] });
const bar = (extra: Record<string, unknown> = {}) => ({ name: "bar", value: 1, ...extra });

function paths(input: unknown): unknown[][] {
  const result = validate(input, registry);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}

describe("bar Part", () => {
  test("accepts negative finite values", () => {
    expect(validate(doc(bar({ value: -5.5 })), registry).ok).toBe(true);
    expect(validate(doc(bar({ value: 0 })), registry).ok).toBe(true);
  });

  test("rejects NaN and infinities at the value path", () => {
    for (const value of [NaN, Infinity, -Infinity]) {
      expect(paths(doc(bar({ value })))).toContainEqual(["parts", 0, "value"]);
    }
  });

  test("accepts the range bounds and rejects values just outside", () => {
    expect(validate(doc(bar({ value: BAR_MIN })), registry).ok).toBe(true);
    expect(validate(doc(bar({ value: BAR_MAX })), registry).ok).toBe(true);
    expect(paths(doc(bar({ value: BAR_MAX + 1 })))).toContainEqual(["parts", 0, "value"]);
    expect(paths(doc(bar({ value: BAR_MIN - 1 })))).toContainEqual(["parts", 0, "value"]);
  });

  test("requires value and rejects a non-number", () => {
    expect(validate(doc({ name: "bar" }), registry).ok).toBe(false);
    expect(paths(doc(bar({ value: "3" })))).toContainEqual(["parts", 0, "value"]);
  });

  test("accepts indent", () => {
    expect(validate(doc(bar({ indent: 4 })), registry).ok).toBe(true);
  });
});
