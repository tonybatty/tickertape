import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkDocument } from "../src/check.js";
import { badPartDocument, validDocument } from "./support.js";

describe("check_document", () => {
  it("Property 1: Valid means both papers", () => {
    // Feature: mcp-server, Property 1: Valid means both papers. Validates: Requirements 2.1, 2.3
    fc.assert(
      fc.property(validDocument, (document) => {
        const answer = checkDocument(document);
        expect(answer.result).toBe("valid");
        if (answer.result !== "valid") return;
        expect(answer.papers["58mm"].lengthMm).toBeGreaterThan(0);
        expect(answer.papers["80mm"].lengthMm).toBeGreaterThan(0);
        expect(Array.isArray(answer.papers["58mm"].notes)).toBe(true);
        expect(Array.isArray(answer.papers["80mm"].notes)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("Property 2: A bad part is named by its path", () => {
    // Feature: mcp-server, Property 2: A bad part is named by its path. Validates: Requirements 2.2
    fc.assert(
      fc.property(badPartDocument, ({ document, index }) => {
        const answer = checkDocument(document);
        expect(answer.result).toBe("invalid");
        if (answer.result !== "invalid") return;
        expect(answer.errors.some((error) => error.path[0] === "parts" && error.path[1] === index)).toBe(true);
        for (const error of answer.errors) expect(error.message.length).toBeGreaterThan(0);
      }),
      { numRuns: 100 },
    );
  });

  it("Property 3: Any JSON gets an answer", () => {
    // Feature: mcp-server, Property 3: Any JSON gets an answer. Validates: Requirements 2.5
    fc.assert(
      fc.property(fc.jsonValue(), (value) => {
        const answer = checkDocument(value);
        expect(["valid", "invalid"]).toContain(answer.result);
        if (value === null || typeof value !== "object" || Array.isArray(value)) {
          expect(answer.result).toBe("invalid");
          if (answer.result === "invalid") expect(answer.errors[0]?.path).toEqual([]);
        }
      }),
      { numRuns: 100 },
    );
    expect(checkDocument(undefined).result).toBe("invalid");
  });

  it("Property 5: Same input, same answer (check)", () => {
    // Feature: mcp-server, Property 5: Same input, same answer. Validates: Requirements 2.6, 4.4
    fc.assert(
      fc.property(fc.oneof(validDocument, badPartDocument.map((bad) => bad.document)), (document) => {
        const before = structuredClone(document);
        const first = checkDocument(document);
        expect(document).toEqual(before);
        expect(checkDocument(document)).toEqual(first);
      }),
      { numRuns: 100 },
    );
  });
});
