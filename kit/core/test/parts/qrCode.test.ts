import { describe, expect, test } from "vitest";
import { DEFAULT_LIMITS } from "../../src/limits.js";
import { qrCodeDefinition } from "../../src/parts/qrCode.js";
import { buildRegistry } from "../../src/registry.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";

const registry = buildRegistry([qrCodeDefinition]);
const doc = (part: Record<string, unknown>) => ({ version: CURRENT_VERSION, parts: [part] });
const qr = (extra: Record<string, unknown> = {}) => ({ name: "qrCode", data: "hello", ...extra });
const max = DEFAULT_LIMITS.maxQrDataLength;

function paths(input: unknown): unknown[][] {
  const result = validate(input, registry);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}

describe("qrCode Part", () => {
  test("requires data", () => {
    expect(validate(doc({ name: "qrCode" }), registry).ok).toBe(false);
  });

  test("rejects an empty string at the data path", () => {
    expect(paths(doc(qr({ data: "" })))).toContainEqual(["parts", 0, "data"]);
  });

  test("accepts exactly maxQrDataLength bytes and rejects one more", () => {
    expect(validate(doc(qr({ data: "a".repeat(max) })), registry).ok).toBe(true);
    expect(paths(doc(qr({ data: "a".repeat(max + 1) })))).toContainEqual(["parts", 0, "data"]);
  });

  test("counts UTF-8 bytes, not code points", () => {
    // "€" is 1 code point and 3 bytes: 1000 of them is under the limit by count, over by bytes.
    const data = "€".repeat(1000);
    expect([...data].length).toBeLessThan(max);
    expect(new TextEncoder().encode(data).length).toBeGreaterThan(max);
    expect(paths(doc(qr({ data })))).toContainEqual(["parts", 0, "data"]);
    expect(validate(doc(qr({ data: "€".repeat(Math.floor(max / 3)) })), registry).ok).toBe(true);
  });

  test("accepts indent, priority and variants", () => {
    expect(
      validate(doc(qr({ indent: 2, priority: 1, variants: [] })), registry).ok,
    ).toBe(true);
  });

  test("rejects other options", () => {
    expect(validate(doc(qr({ size: 3 })), registry).ok).toBe(false);
  });
});
