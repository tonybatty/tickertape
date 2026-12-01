import { describe, expect, test } from "vitest";
import { imageDefinition } from "../../src/parts/image.js";
import { DEFAULT_LIMITS } from "../../src/limits.js";
import { buildRegistry } from "../../src/registry.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";

const registry = buildRegistry([imageDefinition]);
const doc = (part: Record<string, unknown>) => ({ version: CURRENT_VERSION, parts: [part] });

// "abc" encodes to "YWJj" (3 bytes). "ab" encodes to "YWI=" (2 bytes).
const imageData = (extra: Record<string, unknown> = {}) => ({
  data: "YWJj",
  width: 8,
  height: 8,
  byteSize: 3,
  ...extra,
});
const image = (extra: Record<string, unknown> = {}, data: Record<string, unknown> = {}) => ({
  name: "image",
  image: imageData(data),
  ...extra,
});

function paths(input: unknown, limits?: Parameters<typeof validate>[2]): unknown[][] {
  const result = validate(input, registry, limits);
  return result.ok ? [] : result.errors.map((e) => [...e.path]);
}

const partPath = ["parts", 0];

describe("image Part", () => {
  test("accepts valid base64 whose decoded length equals byteSize", () => {
    expect(validate(doc(image()), registry).ok).toBe(true);
    expect(validate(doc(image({}, { data: "YWI=", byteSize: 2 })), registry).ok).toBe(true);
    expect(validate(doc(image({}, { data: "YQ==", byteSize: 1 })), registry).ok).toBe(true);
  });

  test("rejects invalid base64 at the image Part's path", () => {
    for (const data of ["not base64!", "YWJ", "YW Jj", "YWJj\n", "YWJj=", "YQ=", "", "YR=="]) {
      expect(paths(doc(image({}, { data })))).toContainEqual(partPath);
    }
  });

  test("rejects a decoded length that differs from byteSize", () => {
    expect(paths(doc(image({}, { byteSize: 4 })))).toContainEqual(partPath);
    expect(paths(doc(image({}, { byteSize: 2 })))).toContainEqual(partPath);
  });

  test("rejects width or height over maxImageDimension", () => {
    const over = DEFAULT_LIMITS.maxImageDimension + 1;
    expect(paths(doc(image({}, { width: over })))).toContainEqual(partPath);
    expect(paths(doc(image({}, { height: over })))).toContainEqual(partPath);
    expect(
      validate(doc(image({}, { width: DEFAULT_LIMITS.maxImageDimension })), registry).ok,
    ).toBe(true);
  });

  test("rejects byteSize over maxImageBytes", () => {
    expect(paths(doc(image()), { maxImageBytes: 2 })).toContainEqual(partPath);
    expect(validate(doc(image()), registry, { maxImageBytes: 3 }).ok).toBe(true);
  });

  test("has no URL or file-reference option", () => {
    const names = imageDefinition.options.map((o) => o.name);
    expect(names).toEqual(["image", "alignment", "fill", "widthMm", "indent"]);
    expect(imageDefinition.options.some((o) => /url|file|src|href|path/i.test(o.name))).toBe(false);
    expect(paths(doc(image({ url: "https://example.com/a.png" })))).toContainEqual([
      "parts",
      0,
      "url",
    ]);
  });

  test("alignment accepts left, center and right, and nothing else", () => {
    for (const alignment of ["left", "center", "right"]) {
      expect(validate(doc(image({ alignment })), registry).ok).toBe(true);
    }
    for (const alignment of ["middle", "LEFT", "", 1, null]) {
      expect(paths(doc(image({ alignment })))).toContainEqual(["parts", 0, "alignment"]);
    }
    expect(imageDefinition.options.find((o) => o.name === "alignment")?.default).toBe("left");
  });

  test("fill is boolean with default false", () => {
    expect(validate(doc(image({ fill: true })), registry).ok).toBe(true);
    expect(validate(doc(image({ fill: false })), registry).ok).toBe(true);
    expect(paths(doc(image({ fill: "yes" })))).toContainEqual(["parts", 0, "fill"]);
    expect(imageDefinition.options.find((o) => o.name === "fill")?.default).toBe(false);
  });

  test("widthMm rejects zero, negatives, non-finite values and values over the limit", () => {
    const max = DEFAULT_LIMITS.maxImageWidthMm;
    for (const widthMm of [0, -1, Number.NaN, Infinity, -Infinity, max + 1, "5"]) {
      expect(paths(doc(image({ widthMm })))).toContainEqual(["parts", 0, "widthMm"]);
    }
    expect(validate(doc(image({ widthMm: 0.5 })), registry).ok).toBe(true);
    expect(validate(doc(image({ widthMm: max })), registry).ok).toBe(true);
  });

  test("widthMm follows a custom maxImageWidthMm", () => {
    expect(paths(doc(image({ widthMm: 11 })), { maxImageWidthMm: 10 })).toContainEqual([
      "parts",
      0,
      "widthMm",
    ]);
    expect(validate(doc(image({ widthMm: 10 })), registry, { maxImageWidthMm: 10 }).ok).toBe(true);
  });

  test("accepts fill: true together with widthMm", () => {
    expect(validate(doc(image({ fill: true, widthMm: 40 })), registry).ok).toBe(true);
  });

  test("the description says fill takes precedence over widthMm", () => {
    expect(imageDefinition.description).toMatch(/fill.*takes precedence over.*widthMm/i);
  });

  test("accepts indent, priority and an image variant", () => {
    expect(validate(doc(image({ indent: 2, priority: 5 })), registry).ok).toBe(true);
    expect(validate(doc(image({ variants: [image()] })), registry).ok).toBe(true);
  });

  test("requires the image option", () => {
    expect(paths(doc({ name: "image" }))).toContainEqual(partPath);
  });
});
