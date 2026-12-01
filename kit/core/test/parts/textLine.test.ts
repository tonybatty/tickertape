import { describe, expect, test } from "vitest";
import { DEFAULT_LIMITS } from "../../src/limits.js";
import { textLineDefinition } from "../../src/parts/textLine.js";
import { buildRegistry } from "../../src/registry.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";

const registry = buildRegistry([textLineDefinition]);
const text = (value = "hi") => [{ text: value, bold: false }];
const doc = (part: Record<string, unknown>) => ({ version: CURRENT_VERSION, parts: [part] });
const line = (extra: Record<string, unknown> = {}) => ({ name: "textLine", text: text(), ...extra });

function paths(input: unknown): unknown[][] {
  const result = validate(input, registry);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}

describe("textLine Part", () => {
  test("accepts a textLine with Styled_Text", () => {
    expect(validate(doc(line()), registry).ok).toBe(true);
  });

  test("requires text", () => {
    expect(paths(doc({ name: "textLine" }))).toContainEqual(["parts", 0]);
  });

  test("rejects a plain string for text at the text path", () => {
    expect(paths(doc(line({ text: "hi" })))).toContainEqual(["parts", 0, "text"]);
  });

  test("accepts indent from 0 up to maxIndent", () => {
    expect(validate(doc(line({ indent: 0 })), registry).ok).toBe(true);
    expect(validate(doc(line({ indent: DEFAULT_LIMITS.maxIndent })), registry).ok).toBe(true);
  });

  test("rejects indent outside the range or fractional", () => {
    for (const indent of [-1, DEFAULT_LIMITS.maxIndent + 1, 1.5]) {
      expect(paths(doc(line({ indent })))).toContainEqual(["parts", 0, "indent"]);
    }
  });

  test("accepts priority and a textLine variant", () => {
    const part = line({ priority: 5, variants: [line({ text: text("short") })] });
    expect(validate(doc(part), registry).ok).toBe(true);
  });

  test("rejects a variant that is not a textLine", () => {
    const part = line({ variants: [{ name: "bar" }] });
    expect(validate(doc(part), registry).ok).toBe(false);
  });
});
