import { describe, expect, test } from "vitest";
import { generateJsonSchema } from "../src/json-schema.js";
import { DEFAULT_LIMITS } from "../src/limits.js";
import { standardPartDefinitions, standardRegistry } from "../src/parts/index.js";
import { buildRegistry } from "../src/registry.js";
import type { PartDefinition } from "../src/definition.js";

type Json = Record<string, any>;

const schema = generateJsonSchema(standardRegistry) as Json;
const text = JSON.stringify(schema);

/** Every object schema that declares a Part `name` constant, wherever it sits. */
function partSchemas(node: unknown, found: Json[] = []): Json[] {
  if (Array.isArray(node)) node.forEach((n) => partSchemas(n, found));
  else if (typeof node === "object" && node !== null) {
    const obj = node as Json;
    if (typeof obj["properties"]?.["name"]?.const === "string") found.push(obj);
    Object.values(obj).forEach((n) => partSchemas(n, found));
  }
  return found;
}

/** The schema for a Part name. A Part used once may be inlined instead of placed in `$defs`. */
function partSchema(root: Json, name: string): Json {
  const found = partSchemas(root).find((d) => d["properties"]["name"].const === name);
  if (!found) throw new Error(`No schema for ${name}`);
  return found;
}

describe("generateJsonSchema", () => {
  test("the output survives a JSON round trip", () => {
    expect(JSON.parse(JSON.stringify(schema))).toEqual(schema);
  });

  test("every registered Part and option appears with its description and default", () => {
    for (const definition of standardRegistry.definitions.values()) {
      const part = partSchema(schema, definition.name);
      expect(part["description"]).toBe(definition.description);
      for (const option of definition.options) {
        const property = part["properties"][option.name];
        expect(property, `${definition.name}.${option.name}`).toBeDefined();
        if (option.description) expect(property["description"]).toBe(option.description);
        if (option.default !== undefined) expect(property["default"]).toEqual(option.default);
      }
    }
  });

  test("Variants and Priority are described, and recursion uses $ref", () => {
    const textLine = partSchema(schema, "textLine");
    expect(textLine["properties"]["priority"]["type"]).toBe("integer");
    expect(textLine["properties"]["variants"]["items"]["$ref"]).toMatch(/^#\/\$defs\//);
    expect(schema["properties"]["parts"]["items"]["$ref"]).toMatch(/^#\/\$defs\//);
    const group = partSchema(schema, "group");
    expect(JSON.stringify(group["properties"]["children"])).toContain("$ref");
  });

  test("no Custom_Part name appears", () => {
    expect(text).not.toContain("receiptHeader");
    const names = new Set(partSchemas(schema).map((d) => d["properties"]["name"].const));
    expect([...names].sort()).toEqual([...standardRegistry.names].sort());
  });

  test("a non-default Limits object changes the matching bounds", () => {
    const custom = generateJsonSchema(standardRegistry, {
      maxIndent: 7,
      priorityRange: { min: 2, max: 9 },
      maxImageWidthMm: 55,
    }) as Json;
    const textLine = partSchema(custom, "textLine");
    expect(textLine["properties"]["indent"]["maximum"]).toBe(7);
    expect(textLine["properties"]["priority"]).toMatchObject({ minimum: 2, maximum: 9 });
    expect(textLine["properties"]["indent"]["maximum"]).not.toBe(DEFAULT_LIMITS.maxIndent);
    expect(JSON.stringify(custom)).toContain("55");
  });

  test("a test-local definition appears with no other edits", () => {
    const extra: PartDefinition = {
      name: "stamp",
      description: "A test-only stamp.",
      isContainer: false,
      allowsPriorityAndVariants: true,
      options: [
        {
          name: "label",
          kind: { kind: "string", maxLength: 12 },
          required: true,
          default: "OK",
          description: "The stamp label.",
        },
      ],
    };
    const output = generateJsonSchema(buildRegistry([...standardPartDefinitions, extra])) as Json;
    const part = partSchema(output, "stamp");
    expect(part["description"]).toBe("A test-only stamp.");
    expect(part["properties"]["label"]).toMatchObject({
      maxLength: 12,
      default: "OK",
      description: "The stamp label.",
    });
  });

  test("invalid Limits throw", () => {
    expect(() => generateJsonSchema(standardRegistry, { maxParts: -1 })).toThrow();
  });
});
