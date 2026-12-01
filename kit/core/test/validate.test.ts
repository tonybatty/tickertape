import { describe, expect, test } from "vitest";
import type { PartDefinition } from "../src/definition.js";
import { buildRegistry } from "../src/registry.js";
import { validate } from "../src/validate/index.js";
import { closestName, editDistance } from "../src/validate/suggest.js";
import { CURRENT_VERSION, SUPPORTED_VERSIONS } from "../src/version.js";

const line: PartDefinition = {
  name: "line",
  description: "A line.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [
    { name: "text", kind: { kind: "styledText" }, required: true, description: "t" },
    { name: "indent", kind: { kind: "number", min: 0, integer: true }, required: false, description: "i" },
  ],
};

const box: PartDefinition = {
  name: "box",
  description: "A container.",
  isContainer: true,
  requiresNonEmptyChildren: true,
  allowsPriorityAndVariants: true,
  options: [{ name: "children", kind: { kind: "children" }, required: true, description: "c" }],
};

const registry = buildRegistry([line, box]);

const text = (value = "hi") => [{ text: value, bold: false }];
const aLine = (extra: Record<string, unknown> = {}) => ({ name: "line", text: text(), ...extra });
const doc = (parts: unknown[], extra: Record<string, unknown> = {}) => ({
  version: CURRENT_VERSION,
  parts,
  ...extra,
});

function errorsOf(input: unknown, limits?: Parameters<typeof validate>[2]) {
  const result = validate(input, registry, limits);
  if (result.ok) throw new Error("expected a failure");
  return result.errors;
}

function nestedBoxes(depth: number): unknown {
  let part: unknown = aLine();
  for (let i = 0; i < depth; i += 1) part = { name: "box", children: [part] };
  return part;
}

describe("valid documents", () => {
  test("a valid document succeeds", () => {
    const result = validate(doc([aLine(), { name: "box", children: [aLine()] }]), registry);
    expect(result.ok).toBe(true);
  });

  test("an empty document succeeds", () => {
    expect(validate(doc([]), registry).ok).toBe(true);
  });

  test("valid output has no null or undefined at any depth", () => {
    const result = validate(
      doc([aLine({ variants: [aLine()] }), { name: "box", children: [aLine({ indent: 2 })] }]),
      registry,
    );
    expect(result.ok).toBe(true);
    const walk = (value: unknown): void => {
      expect(value).not.toBeNull();
      expect(value).not.toBeUndefined();
      if (typeof value === "object" && value !== null) Object.values(value).forEach(walk);
    };
    if (result.ok) walk(result.document);
  });
});

describe("non-object input", () => {
  test.each([null, undefined, 5, "text", [], [doc([])], true])("%j fails at the root", (value) => {
    const errors = errorsOf(value);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.path).toEqual([]);
  });
});

describe("version", () => {
  test("an unsupported version is reported at [version] with the supported versions", () => {
    const errors = errorsOf({ version: "999", parts: [] });
    expect(errors[0]?.path).toEqual(["version"]);
    for (const version of SUPPORTED_VERSIONS) expect(errors[0]?.message).toContain(version);
  });

  test("a missing version is reported at [version]", () => {
    expect(errorsOf({ parts: [] })[0]?.path).toEqual(["version"]);
  });

  test("a non-string version is reported at [version]", () => {
    expect(errorsOf({ version: 1, parts: [] })[0]?.path).toEqual(["version"]);
  });
});

describe("error paths", () => {
  test("an unknown Part name gives the Part's path", () => {
    const errors = errorsOf(doc([aLine(), { name: "banana" }]));
    expect(errors).toHaveLength(1);
    expect(errors[0]?.path).toEqual(["parts", 1]);
  });

  test("an unknown Part name says Custom_Parts must be expanded first", () => {
    expect(errorsOf(doc([{ name: "banana" }]))[0]?.message).toMatch(/Custom_Parts must be expanded/);
  });

  test("a missing or non-string Part name gives the Part's path", () => {
    expect(errorsOf(doc([{ text: text() }]))[0]?.path).toEqual(["parts", 0]);
    expect(errorsOf(doc([{ name: 5 }]))[0]?.path).toEqual(["parts", 0]);
  });

  test("an undeclared option gives the option's path", () => {
    const errors = errorsOf(doc([aLine(), { name: "box", children: [aLine({ color: "red" })] }]));
    expect(errors).toHaveLength(1);
    expect(errors[0]?.path).toEqual(["parts", 1, "children", 0, "color"]);
  });

  test("a wrong type or out-of-range value gives the value's path", () => {
    expect(errorsOf(doc([aLine({ indent: "2" })]))[0]?.path).toEqual(["parts", 0, "indent"]);
    expect(errorsOf(doc([aLine({ indent: -1 })]))[0]?.path).toEqual(["parts", 0, "indent"]);
    expect(errorsOf(doc([aLine({ priority: 101 })]))[0]?.path).toEqual(["parts", 0, "priority"]);
    expect(errorsOf(doc([aLine({ text: [{ text: "", bold: false }] })]))[0]?.path).toEqual([
      "parts",
      0,
      "text",
      0,
      "text",
    ]);
  });

  test("null and undefined options give the option's path", () => {
    expect(errorsOf(doc([aLine({ indent: null })]))[0]?.path).toEqual(["parts", 0, "indent"]);
    expect(errorsOf(doc([aLine({ indent: undefined })]))[0]?.path).toEqual(["parts", 0, "indent"]);
  });

  test("a missing required option gives the Part's path", () => {
    const errors = errorsOf(doc([{ name: "box", children: [{ name: "line" }] }]));
    expect(errors).toHaveLength(1);
    expect(errors[0]?.path).toEqual(["parts", 0, "children", 0]);
  });

  test("a Variant of another name gives the Variant's path", () => {
    const errors = errorsOf(doc([aLine({ variants: [{ name: "box", children: [aLine()] }] })]));
    expect(errors[0]?.path).toEqual(["parts", 0, "variants", 0]);
  });

  test("an empty container gives the container's path", () => {
    expect(errorsOf(doc([{ name: "box", children: [] }]))[0]?.path).toEqual(["parts", 0]);
  });

  test("an undeclared root key gives its path", () => {
    expect(errorsOf(doc([], { extra: 1 }))[0]?.path).toEqual(["extra"]);
  });

  test("a non-array parts gives [parts]", () => {
    expect(errorsOf({ version: CURRENT_VERSION, parts: {} })[0]?.path).toEqual(["parts"]);
  });
});

describe("suggestions", () => {
  test("a Part name within edit distance 2 gets a suggestion", () => {
    expect(errorsOf(doc([{ name: "lin" }]))[0]?.suggestion).toBe("line");
    expect(errorsOf(doc([{ name: "bxo", children: [] }]))[0]?.suggestion).toBe("box");
  });

  test("a Part name further away gets none", () => {
    expect(errorsOf(doc([{ name: "banana" }]))[0]).not.toHaveProperty("suggestion");
  });

  test("an option name within edit distance 2 gets a suggestion", () => {
    expect(errorsOf(doc([aLine({ indnt: 1 })]))[0]?.suggestion).toBe("indent");
    expect(errorsOf(doc([aLine({ priorty: 1 })]))[0]?.suggestion).toBe("priority");
  });

  test("an option name further away gets none", () => {
    expect(errorsOf(doc([aLine({ colour: "red" })]))[0]).not.toHaveProperty("suggestion");
  });

  test("editDistance and closestName", () => {
    expect(editDistance("kitten", "sitting")).toBe(3);
    expect(editDistance("", "abc")).toBe(3);
    expect(editDistance("same", "same")).toBe(0);
    expect(closestName("abc", ["abd", "xyz"])).toBe("abd");
    expect(closestName("abc", ["xyz"])).toBeUndefined();
    expect(closestName("abcd", ["abxx"], 1)).toBeUndefined();
  });
});

describe("error cap", () => {
  test("more than 100 problems returns exactly 100 errors", () => {
    const parts = Array.from({ length: 150 }, () => ({ name: "banana" }));
    expect(errorsOf(doc(parts))).toHaveLength(100);
  });

  test("100 or fewer problems are all returned", () => {
    const parts = Array.from({ length: 100 }, () => ({ name: "banana" }));
    expect(errorsOf(doc(parts))).toHaveLength(100);
    expect(errorsOf(doc(parts.slice(0, 7)))).toHaveLength(7);
  });
});

describe("never throws", () => {
  test("a throwing getter", () => {
    const part = aLine();
    Object.defineProperty(part, "indent", {
      enumerable: true,
      get() {
        throw new Error("boom");
      },
    });
    const result = validate(doc([part]), registry);
    expect(result.ok).toBe(false);
  });

  test("a throwing getter on the root", () => {
    const root = { version: CURRENT_VERSION };
    Object.defineProperty(root, "parts", {
      enumerable: true,
      get() {
        throw new Error("boom");
      },
    });
    expect(validate(root, registry).ok).toBe(false);
  });

  test("a circular reference through children", () => {
    const outer: Record<string, unknown> = { name: "box", children: [] };
    (outer["children"] as unknown[]).push(outer);
    const errors = errorsOf(doc([outer]));
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0]?.path).toEqual(["parts", 0]);
  });

  test("a circular reference through variants", () => {
    const part: Record<string, unknown> = aLine();
    part["variants"] = [part];
    expect(validate(doc([part]), registry).ok).toBe(false);
  });

  test("a document that contains itself", () => {
    const root: Record<string, unknown> = { version: CURRENT_VERSION };
    root["parts"] = [root];
    expect(validate(root, registry).ok).toBe(false);
  });

  test("very deep nesting", () => {
    const result = validate(doc([nestedBoxes(20000)]), registry);
    expect(result.ok).toBe(false);
  });

  test("the same object used twice is not a cycle", () => {
    const shared = aLine();
    expect(validate(doc([shared, shared]), registry).ok).toBe(true);
  });
});

describe("Part count", () => {
  test("counts nested Parts and Variants, and reports the first Part beyond the maximum", () => {
    const parts = [
      aLine({ variants: [aLine(), aLine()] }), // 3 Parts
      { name: "box", children: [aLine(), aLine()] }, // 3 Parts, 6 so far
      aLine(), // 7th
    ];
    expect(validate(doc(parts), registry, { maxParts: 7 }).ok).toBe(true);
    const errors = errorsOf(doc(parts), { maxParts: 6 });
    expect(errors).toHaveLength(1);
    expect(errors[0]?.path).toEqual(["parts", 2]);
  });

  test("a nested Part can be the first beyond the maximum", () => {
    const parts = [aLine(), { name: "box", children: [aLine(), aLine()] }];
    const errors = errorsOf(doc(parts), { maxParts: 3 });
    expect(errors[0]?.path).toEqual(["parts", 1, "children", 1]);
  });

  test("a Variant can be the first beyond the maximum", () => {
    const errors = errorsOf(doc([aLine({ variants: [aLine(), aLine()] })]), { maxParts: 2 });
    expect(errors[0]?.path).toEqual(["parts", 0, "variants", 1]);
  });
});

describe("nesting depth", () => {
  test("exactly the maximum depth is accepted", () => {
    // 3 boxes around a line: the boxes sit at depths 1 to 3, the line at depth 4.
    expect(validate(doc([nestedBoxes(3)]), registry, { maxNestingDepth: 4 }).ok).toBe(true);
  });

  test("one level deeper is reported at the deepest allowed container", () => {
    const errors = errorsOf(doc([nestedBoxes(4)]), { maxNestingDepth: 4 });
    expect(errors).toHaveLength(1);
    expect(errors[0]?.path).toEqual(["parts", 0, "children", 0, "children", 0, "children", 0]);
  });

  test("no errors come from below the deepest allowed container", () => {
    let part: unknown = aLine({ extra: 1 });
    for (let i = 0; i < 6; i += 1) part = { name: "box", children: [part] };
    const errors = errorsOf(doc([part]), { maxNestingDepth: 3 });
    expect(errors).toHaveLength(1);
    expect(errors[0]?.path).toEqual(["parts", 0, "children", 0, "children", 0]);
  });

  test("problems outside the pruned branch are still reported", () => {
    const errors = errorsOf(doc([nestedBoxes(5), aLine({ extra: 1 })]), { maxNestingDepth: 2 });
    expect(errors.map((e) => e.path)).toContainEqual(["parts", 1, "extra"]);
    expect(errors.map((e) => e.path)).toContainEqual(["parts", 0, "children", 0]);
  });

  test("the default maximum is 32", () => {
    expect(validate(doc([nestedBoxes(31)]), registry).ok).toBe(true);
    expect(validate(doc([nestedBoxes(32)]), registry).ok).toBe(false);
  });
});

describe("Limits", () => {
  test("overrides apply", () => {
    expect(validate(doc([aLine({ text: text("abcdef") })]), registry).ok).toBe(true);
    const errors = errorsOf(doc([aLine({ text: text("abcdef") })]), { maxTextLength: 5 });
    expect(errors[0]?.path).toEqual(["parts", 0, "text"]);
  });

  test("a priority range override applies", () => {
    expect(validate(doc([aLine({ priority: 50 })]), registry, { priorityRange: { min: 0, max: 10 } }).ok).toBe(
      false,
    );
  });

  test.each([0, -1, 1.5, NaN, "5"])("invalid maxParts %j names the field", (value) => {
    const errors = errorsOf(doc([]), { maxParts: value as unknown as number });
    expect(errors[0]?.path).toEqual(["limits", "maxParts"]);
  });
});
