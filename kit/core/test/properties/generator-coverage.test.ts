import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { standardRegistry } from "../../src/parts/index.js";
import { validate } from "../../src/validate/index.js";
import { allPartsDocumentArbitrary } from "../support/arbitraries.js";

// Feature: receipt-document, Property 11: The generator covers every Part and every option
// Validates: Requirements 2.8, 13.11

const SAMPLE_SIZE = 500;

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === "object" && value !== null;
}

/** Visits every Part, at any depth, in `parts`, `children`, `items` and `variants`. */
function collectParts(value: unknown, into: Obj[] = []): Obj[] {
  if (Array.isArray(value)) {
    for (const item of value) collectParts(item, into);
  } else if (isObject(value)) {
    if (typeof value["name"] === "string") into.push(value);
    for (const inner of Object.values(value)) collectParts(inner, into);
  }
  return into;
}

function collectRuns(value: unknown, into: Obj[] = []): Obj[] {
  if (Array.isArray(value)) {
    for (const item of value) collectRuns(item, into);
  } else if (isObject(value)) {
    if ("bold" in value && "text" in value) into.push(value);
    for (const inner of Object.values(value)) collectRuns(inner, into);
  }
  return into;
}

const documents = fc.sample(allPartsDocumentArbitrary(standardRegistry), SAMPLE_SIZE);
const parts = documents.flatMap((doc) => collectParts(doc.parts));

describe("Property 11: the generator covers every Part and every option", () => {
  test("the sample has the requested size", () => {
    expect(documents).toHaveLength(SAMPLE_SIZE);
  });

  for (const definition of standardRegistry.definitions.values()) {
    describe(definition.name, () => {
      const ofName = parts.filter((part) => part["name"] === definition.name);

      test("appears in the sample", () => {
        expect(ofName.length).toBeGreaterThan(0);
      });

      for (const option of definition.options) {
        test(`option "${option.name}" is present in some Part`, () => {
          expect(ofName.some((part) => option.name in part)).toBe(true);
        });

        if (!option.required) {
          test(`optional option "${option.name}" is absent from some Part`, () => {
            expect(ofName.some((part) => !(option.name in part))).toBe(true);
          });
        }
      }
    });
  }

  test("an absent optional option is a missing key, never undefined", () => {
    for (const part of parts) {
      for (const value of Object.values(part)) expect(value).not.toBeUndefined();
    }
  });

  test("tables appear with headerRows and with footerRows", () => {
    const tables = parts.filter((part) => part["name"] === "table");
    expect(tables.some((table) => "headerRows" in table)).toBe(true);
    expect(tables.some((table) => "footerRows" in table)).toBe(true);
  });

  test("Styled_Runs appear with bold true and with bold false", () => {
    const runs = documents.flatMap((doc) => collectRuns(doc.parts));
    expect(runs.some((run) => run["bold"] === true)).toBe(true);
    expect(runs.some((run) => run["bold"] === false)).toBe(true);
  });

  test("qrCode and cut Parts appear", () => {
    expect(parts.some((part) => part["name"] === "qrCode")).toBe(true);
    expect(parts.some((part) => part["name"] === "cut")).toBe(true);
  });

  test("every generated document passes the Validator", () => {
    for (const doc of documents) {
      const result = validate(doc, standardRegistry);
      if (!result.ok) throw new Error(JSON.stringify(result.errors.slice(0, 3)));
    }
  });
});
