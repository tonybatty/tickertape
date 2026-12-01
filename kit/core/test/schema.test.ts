import { describe, expect, test } from "vitest";
import type { PartDefinition } from "../src/definition.js";
import { DEFAULT_LIMITS, type Limits } from "../src/limits.js";
import { buildRegistry } from "../src/registry.js";
import { buildSchemas } from "../src/schema/parts.js";
import { CURRENT_VERSION, SUPPORTED_VERSIONS } from "../src/version.js";

const kinds: PartDefinition = {
  name: "kinds",
  description: "One option per kind.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [
    { name: "str", kind: { kind: "string", maxLength: 5 }, required: false, description: "s" },
    { name: "num", kind: { kind: "number", min: 0, max: 10, integer: true }, required: false, description: "n", default: 3 },
    { name: "neg", kind: { kind: "number", min: -5, max: 5, allowNegative: true }, required: false, description: "neg" },
    { name: "flag", kind: { kind: "boolean" }, required: false, description: "b" },
    { name: "mode", kind: { kind: "enum", values: ["a", "b"] }, required: false, description: "e" },
    { name: "text", kind: { kind: "styledText" }, required: false, description: "t" },
    { name: "image", kind: { kind: "imageData" }, required: false, description: "i" },
    { name: "cols", kind: { kind: "tableColumns" }, required: false, description: "c" },
    { name: "rows", kind: { kind: "tableRows" }, required: false, description: "r" },
    { name: "need", kind: { kind: "string" }, required: true, description: "required" },
  ],
};

const box: PartDefinition = {
  name: "box",
  description: "A container.",
  isContainer: true,
  requiresNonEmptyChildren: true,
  allowsPriorityAndVariants: true,
  options: [{ name: "children", kind: { kind: "children" }, required: true, description: "kids" }],
};

const list: PartDefinition = {
  name: "list",
  description: "A list.",
  isContainer: true,
  allowsPriorityAndVariants: true,
  options: [{ name: "items", kind: { kind: "listItems" }, required: true, description: "items" }],
};

const listItem: PartDefinition = {
  name: "listItem",
  description: "An item.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [{ name: "text", kind: { kind: "styledText" }, required: true, description: "t" }],
};

const registry = buildRegistry([kinds, box, list, listItem]);

function schemas(limits: Partial<Limits> = {}) {
  return buildSchemas(registry, { ...DEFAULT_LIMITS, ...limits });
}

const ok = (part: unknown, limits?: Partial<Limits>) => schemas(limits).part.safeParse(part);
const k = (extra: Record<string, unknown> = {}) => ({ name: "kinds", need: "x", ...extra });
const run = (text: string, bold = false) => ({ text, bold });

describe("strict objects", () => {
  test("accepts a minimal Part", () => {
    expect(ok(k()).success).toBe(true);
  });

  test("rejects an undeclared option", () => {
    expect(ok(k({ extra: 1 })).success).toBe(false);
  });

  test("rejects a missing required option", () => {
    expect(ok({ name: "kinds" }).success).toBe(false);
  });

  test("rejects null and undefined for an optional option", () => {
    expect(ok(k({ str: null })).success).toBe(false);
    expect(ok(k({ str: undefined })).success).toBe(false);
  });

  test("an absent optional option stays absent and defaults are not written", () => {
    const result = ok(k());
    expect(result.success && result.data).toEqual({ name: "kinds", need: "x" });
    expect(result.success && "num" in (result.data as object)).toBe(false);
  });
});

describe("numbers", () => {
  test("negative values need allowNegative", () => {
    expect(ok(k({ neg: -3 })).success).toBe(true);
    expect(ok(k({ num: -1 })).success).toBe(false);
  });

  test("rejects NaN, Infinity and out-of-range values", () => {
    for (const bad of [NaN, Infinity, -Infinity, 6, -6]) {
      expect(ok(k({ neg: bad })).success).toBe(false);
    }
    expect(ok(k({ num: 11 })).success).toBe(false);
  });

  test("enforces integer", () => {
    expect(ok(k({ num: 1.5 })).success).toBe(false);
    expect(ok(k({ neg: 1.5 })).success).toBe(true);
  });
});

describe("other kinds", () => {
  test("string maxLength, boolean and enum", () => {
    expect(ok(k({ str: "abcde" })).success).toBe(true);
    expect(ok(k({ str: "abcdef" })).success).toBe(false);
    expect(ok(k({ flag: "yes" })).success).toBe(false);
    expect(ok(k({ mode: "a" })).success).toBe(true);
    expect(ok(k({ mode: "c" })).success).toBe(false);
  });

  test("imageData needs its four fields", () => {
    const image = { data: "AAAA", width: 1, height: 1, byteSize: 3 };
    expect(ok(k({ image })).success).toBe(true);
    expect(ok(k({ image: { data: "AAAA" } })).success).toBe(false);
  });

  test("table columns and rows", () => {
    expect(ok(k({ cols: [{}, { priority: 5, minWidth: 2 }] })).success).toBe(true);
    expect(ok(k({ cols: [] })).success).toBe(false);
    expect(ok(k({ cols: [{ priority: 101 }] })).success).toBe(false);
    expect(ok(k({ cols: [{ minWidth: 0 }] })).success).toBe(false);
    expect(ok(k({ rows: [[[run("a")], [run("b")]]] })).success).toBe(true);
    expect(ok(k({ rows: [] })).success).toBe(false);
    expect(ok(k({ rows: [[]] })).success).toBe(false);
  });

  test("a table column beyond maxTableColumns is reported at that column", () => {
    const result = ok(k({ cols: [{}, {}, {}] }), { maxTableColumns: 2 });
    expect(result.success).toBe(false);
    expect(!result.success && result.error.issues[0]?.path).toEqual(["cols", 2]);
  });
});

describe("Styled_Text", () => {
  test("accepts runs and keeps their order", () => {
    const text = [run("b", true), run("a"), run("c", true)];
    const result = ok(k({ text }));
    expect(result.success && (result.data as { text: unknown }).text).toEqual(text);
  });

  test("rejects a plain string and an empty list", () => {
    expect(ok(k({ text: "hi" })).success).toBe(false);
    expect(ok(k({ text: [] })).success).toBe(false);
  });

  test("rejects an empty run, extra keys and a non-boolean bold", () => {
    expect(ok(k({ text: [run("")] })).success).toBe(false);
    expect(ok(k({ text: [{ text: "a", bold: false, x: 1 }] })).success).toBe(false);
    expect(ok(k({ text: [{ text: "a", bold: "no" }] })).success).toBe(false);
    expect(ok(k({ text: [{ text: "a" }] })).success).toBe(false);
  });

  test("counts code points against maxTextLength", () => {
    const limits = { maxTextLength: 4 };
    expect(ok(k({ text: [run("ab"), run("cd")] }), limits).success).toBe(true);
    expect(ok(k({ text: [run("ab"), run("cde")] }), limits).success).toBe(false);
    // Each emoji is one code point and two UTF-16 units.
    expect(ok(k({ text: [run("😀😀😀😀")] }), limits).success).toBe(true);
    expect(ok(k({ text: [run("😀😀😀😀😀")] }), limits).success).toBe(false);
  });
});

describe("priority and variants", () => {
  test("priority must be an integer within the range", () => {
    expect(ok(k({ priority: 0 })).success).toBe(true);
    expect(ok(k({ priority: 100 })).success).toBe(true);
    expect(ok(k({ priority: 101 })).success).toBe(false);
    expect(ok(k({ priority: -1 })).success).toBe(false);
    expect(ok(k({ priority: 1.5 })).success).toBe(false);
    expect(ok(k({ priority: 5 }), { priorityRange: { min: 0, max: 4 } }).success).toBe(false);
  });

  test("a Variant of the same name is accepted", () => {
    expect(ok(k({ variants: [k({ priority: 1 })] })).success).toBe(true);
  });

  test("a Variant with a different name is rejected", () => {
    expect(ok(k({ variants: [{ name: "box", children: [k()] }] })).success).toBe(false);
  });

  test("a Variant that breaks the Part rules is rejected", () => {
    expect(ok(k({ variants: [{ name: "kinds" }] })).success).toBe(false);
    expect(ok(k({ variants: [k({ extra: 1 })] })).success).toBe(false);
  });
});

describe("containers", () => {
  test("children follow the same rules as top-level Parts", () => {
    expect(ok({ name: "box", children: [k()] }).success).toBe(true);
    expect(ok({ name: "box", children: [k({ extra: 1 })] }).success).toBe(false);
    expect(ok({ name: "box", children: [{ name: "nope" }] }).success).toBe(false);
  });

  test("nested containers are validated", () => {
    const deep = { name: "box", children: [{ name: "box", children: [k({ priority: 500 })] }] };
    expect(ok(deep).success).toBe(false);
  });

  test("requiresNonEmptyChildren rejects an empty list, reported on the container", () => {
    const result = ok({ name: "box", children: [] });
    expect(result.success).toBe(false);
    expect(!result.success && result.error.issues[0]?.path).toEqual([]);
  });

  test("listItem is only valid in list items", () => {
    const item = { name: "listItem", text: [run("a")] };
    expect(ok({ name: "list", items: [item] }).success).toBe(true);
    expect(ok({ name: "list", items: [] }).success).toBe(false);
    expect(ok({ name: "list", items: [k()] }).success).toBe(false);
    expect(ok(item).success).toBe(false);
    expect(ok({ name: "box", children: [item] }).success).toBe(false);
  });
});

describe("root schema", () => {
  const root = (value: unknown) => schemas().root.safeParse(value);

  test("requires version and parts", () => {
    expect(root({ version: CURRENT_VERSION, parts: [k()] }).success).toBe(true);
    expect(root({ parts: [] }).success).toBe(false);
    expect(root({ version: CURRENT_VERSION }).success).toBe(false);
    expect(root({ version: "999", parts: [] }).success).toBe(false);
    expect(root({ version: CURRENT_VERSION, parts: [], extra: 1 }).success).toBe(false);
  });

  test("keeps Part order", () => {
    const parts = [k({ str: "1" }), k({ str: "2" }), k({ str: "3" })];
    const result = root({ version: SUPPORTED_VERSIONS[0], parts });
    expect(result.success && (result.data as { parts: unknown }).parts).toEqual(parts);
  });

  test("is cached per registry and Limits", () => {
    expect(schemas()).toBe(schemas());
    expect(schemas({ maxTextLength: 5 })).not.toBe(schemas());
  });
});
