import { describe, expect, test } from "vitest";
import { expand, type CustomPartDefinition } from "../src/expand.js";
import { standardRegistry } from "../src/parts/index.js";
import { validate } from "../src/validate/index.js";
import { CURRENT_VERSION } from "../src/version.js";

const text = (value: string) => [{ text: value, bold: false }];
const line = (value: string) => ({ name: "textLine", text: text(value) });
const doc = (parts: unknown[]) => ({ version: CURRENT_VERSION, parts });

const banner: CustomPartDefinition = {
  name: "banner",
  expand: (options) => [{ name: "bar", value: 1 }, line(String(options["title"]))],
};

// A Variant must have its parent's Part name, so this one returns a single textLine.
const short: CustomPartDefinition = { name: "short", expand: (options) => [line(String(options["title"]))] };

const run = (parts: unknown[], defs: CustomPartDefinition[] = [banner], limits?: Parameters<typeof expand>[3]) =>
  expand(doc(parts), defs, standardRegistry, limits);

function names(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((v) => names(v, found));
  else if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    if (typeof record["name"] === "string") found.push(record["name"]);
    Object.values(record).forEach((v) => names(v, found));
  }
  return found;
}

function errorsOf(result: ReturnType<typeof expand>) {
  if (result.ok) throw new Error("expected a failure");
  return result.errors;
}

describe("expand", () => {
  test("replaces a top-level Custom_Part", () => {
    const result = run([line("a"), { name: "banner", title: "T" }]);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.document.parts).toEqual([line("a"), { name: "bar", value: 1 }, line("T")]);
  });

  test("replaces a Custom_Part inside a group, a listItem and a Variant", () => {
    const result = run([
      { name: "group", children: [{ name: "banner", title: "G" }] },
      { name: "list", items: [{ name: "listItem", text: text("i"), children: [{ name: "banner", title: "L" }] }] },
      { ...line("v"), variants: [{ name: "short", title: "V" }] },
    ], [banner, short]);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    expect(names(result.document)).not.toContain("banner");
    expect(JSON.stringify(result.document)).toContain('"G"');
    expect(JSON.stringify(result.document)).toContain('"L"');
    expect(JSON.stringify(result.document)).toContain('"V"');
  });

  test("output contains only registry Parts and passes validate without definitions", () => {
    const result = run([{ name: "banner", title: "x" }]);
    if (!result.ok) throw new Error("failed");
    for (const name of names(result.document)) expect(standardRegistry.get(name)).toBeDefined();
    expect(validate(result.document, standardRegistry).ok).toBe(true);
  });

  test("does not change the input", () => {
    const input = doc([{ name: "banner", title: "x" }]);
    const copy = structuredClone(input);
    expand(input, [banner], standardRegistry);
    expect(input).toEqual(copy);
  });

  test("a definition returning invalid Parts gives an error at the Custom_Part's path", () => {
    const bad: CustomPartDefinition = { name: "bad", expand: () => [{ name: "textLine" }] };
    const errors = errorsOf(run([line("a"), { name: "group", children: [{ name: "bad" }] }], [bad]));
    expect(errors.map((e) => e.path)).toContainEqual(["parts", 1, "children", 0]);
  });

  test("a definition returning something that is not Parts gives an error at its path", () => {
    const bad: CustomPartDefinition = { name: "bad", expand: () => 42 };
    expect(errorsOf(run([{ name: "bad" }], [bad]))[0]?.path).toEqual(["parts", 0]);
    const worse: CustomPartDefinition = { name: "worse", expand: () => ["x"] };
    expect(errorsOf(run([{ name: "worse" }], [worse]))[0]?.path).toEqual(["parts", 0]);
  });

  test("nested Custom_Parts expand until none remain", () => {
    const outer: CustomPartDefinition = { name: "outer", expand: () => [{ name: "banner", title: "in" }] };
    const result = run([{ name: "outer" }], [outer, banner]);
    if (!result.ok) throw new Error("failed");
    expect(result.document.parts).toEqual([{ name: "bar", value: 1 }, line("in")]);
  });

  test("exceeding maxExpansionDepth gives an error at the Custom_Part's path", () => {
    const loop: CustomPartDefinition = { name: "loop", expand: () => [{ name: "loop" }] };
    const errors = errorsOf(run([line("a"), { name: "loop" }], [loop], { maxExpansionDepth: 3 }));
    expect(errors).toHaveLength(1);
    expect(errors[0]?.path).toEqual(["parts", 1]);
  });

  test("exceeding maxParts gives an error at the Custom_Part's path", () => {
    const wide: CustomPartDefinition = { name: "wide", expand: () => Array.from({ length: 10 }, () => line("w")) };
    const errors = errorsOf(run([line("a"), { name: "wide" }], [wide], { maxParts: 5 }));
    expect(errors[0]?.path).toEqual(["parts", 1]);
  });

  test("a throwing definition gives an error at its path and others still expand", () => {
    const boom: CustomPartDefinition = {
      name: "boom",
      expand: () => {
        throw new Error("nope");
      },
    };
    const result = run([{ name: "boom" }, { name: "banner", title: "x" }, { name: "boom" }], [boom, banner]);
    const errors = errorsOf(result);
    expect(errors.map((e) => e.path)).toEqual([["parts", 0], ["parts", 2]]);
    expect(errors[0]?.message).toContain("nope");
  });

  test("a Custom_Part does not replace a standard Part of the same name", () => {
    const shadow: CustomPartDefinition = { name: "textLine", expand: () => [] };
    expect(run([line("a")], [shadow]).ok).toBe(true);
  });

  test("an unknown name with no definition is reported by validate", () => {
    expect(errorsOf(run([{ name: "mystery" }]))[0]?.path).toEqual(["parts", 0]);
  });

  test("never throws on odd input", () => {
    expect(expand(null, [banner], standardRegistry).ok).toBe(false);
    expect(expand(doc([{ name: "banner" }]), [banner], standardRegistry, { maxParts: -1 }).ok).toBe(false);
  });
});
