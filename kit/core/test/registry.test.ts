import { describe, expect, test } from "vitest";
import type { PartDefinition } from "../src/definition.js";
import { buildRegistry } from "../src/registry.js";

const alpha: PartDefinition = {
  name: "alpha",
  description: "Test Part alpha.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [
    {
      name: "label",
      kind: { kind: "string" },
      required: true,
      description: "A label.",
    },
  ],
};

const beta: PartDefinition = {
  name: "beta",
  description: "Test Part beta, with no implicit options.",
  isContainer: false,
  allowsPriorityAndVariants: false,
  options: [],
};

describe("buildRegistry", () => {
  test("throws on two definitions with the same name", () => {
    expect(() => buildRegistry([alpha, { ...alpha }])).toThrow(/alpha/);
  });

  test("names and get return the registered definitions", () => {
    const registry = buildRegistry([alpha, beta]);
    expect(registry.names).toEqual(["alpha", "beta"]);
    expect(registry.get("alpha")?.name).toBe("alpha");
    expect(registry.get("beta")?.name).toBe("beta");
    expect(registry.get("gamma")).toBeUndefined();
    expect([...registry.definitions.keys()]).toEqual(["alpha", "beta"]);
  });

  test("allowsPriorityAndVariants: true merges in priority and variants", () => {
    const options = buildRegistry([alpha]).get("alpha")!.options.map((o) => o.name);
    expect(options).toEqual(["label", "priority", "variants"]);
  });

  test("the implicit options are optional", () => {
    const options = buildRegistry([alpha]).get("alpha")!.options;
    expect(options.find((o) => o.name === "priority")?.required).toBe(false);
    expect(options.find((o) => o.name === "variants")?.required).toBe(false);
  });

  test("allowsPriorityAndVariants: false merges in neither", () => {
    expect(buildRegistry([beta]).get("beta")!.options).toEqual([]);
  });

  test("the input definitions are not changed", () => {
    buildRegistry([alpha]);
    expect(alpha.options.map((o) => o.name)).toEqual(["label"]);
  });

  test("throws when a definition declares priority itself", () => {
    const clash: PartDefinition = {
      ...alpha,
      name: "clash",
      options: [{ name: "priority", kind: { kind: "boolean" }, required: false, description: "x" }],
    };
    expect(() => buildRegistry([clash])).toThrow(/priority/);
  });
});
