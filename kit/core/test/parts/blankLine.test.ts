import { describe, expect, test } from "vitest";
import { blankLineDefinition } from "../../src/parts/blankLine.js";
import { buildRegistry } from "../../src/registry.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";

const registry = buildRegistry([blankLineDefinition]);
const doc = (part: Record<string, unknown>) => ({ version: CURRENT_VERSION, parts: [part] });
const blank = (extra: Record<string, unknown> = {}) => ({ name: "blankLine", ...extra });

function paths(input: unknown): unknown[][] {
  const result = validate(input, registry);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}

describe("blankLine Part", () => {
  test("accepts { name: 'blankLine' }", () => {
    expect(validate(doc(blank()), registry).ok).toBe(true);
  });

  test("accepts priority and a blankLine variant", () => {
    expect(validate(doc(blank({ priority: 3 })), registry).ok).toBe(true);
    expect(validate(doc(blank({ variants: [blank()] })), registry).ok).toBe(true);
  });

  test("rejects indent at the indent path", () => {
    expect(paths(doc(blank({ indent: 1 })))).toContainEqual(["parts", 0, "indent"]);
  });

  test("rejects any other option at that option's path", () => {
    expect(paths(doc(blank({ text: "hi" })))).toContainEqual(["parts", 0, "text"]);
    expect(paths(doc(blank({ height: 2 })))).toContainEqual(["parts", 0, "height"]);
  });
});
