import { layout, render, type ReceiptDocument } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { previewDocument } from "../src/check.js";
import { badPartDocument, decodePng, PAPERS, validDocument } from "./support.js";

describe("preview_document", () => {
  it("Property 4: The PNG is as wide as the paper", () => {
    // Feature: mcp-server, Property 4: The PNG is as wide as the paper. Validates: Requirements 3.1, 3.2
    fc.assert(
      fc.property(validDocument, fc.constantFrom(...PAPERS), (document, paper) => {
        const preview = previewDocument(document, paper.mm);
        expect(preview.ok).toBe(true);
        if (!preview.ok) return;
        const bitmap = decodePng(preview.png);
        expect(bitmap.width).toBe(paper.dots);
        expect(preview.widthDots).toBe(paper.dots);
        expect(bitmap.height).toBe(preview.heightDots);
        expect(preview.lengthMm).toBeGreaterThan(0);
      }),
      { numRuns: 100 },
    );
  });

  it("Property 4: a plain document is the height that layout and render give", () => {
    // Feature: mcp-server, Property 4: The PNG is as wide as the paper. Validates: Requirements 3.1
    const plain = { version: "1", parts: [{ name: "textLine", text: [{ text: "Hello", bold: false }] }] };
    for (const paper of PAPERS) {
      const preview = previewDocument(plain, paper.mm);
      const laid = layout(plain as unknown as ReceiptDocument, paper.device.printer);
      if (!preview.ok || !laid.ok) throw new Error("the plain document should be valid");
      const drawn = render(laid.page, paper.device.printer);
      if (!drawn.ok) throw new Error(drawn.error.message);
      expect(decodePng(preview.png)).toEqual(drawn.bitmap);
    }
  });

  it("Property 5: Same input, same answer (preview)", () => {
    // Feature: mcp-server, Property 5: Same input, same answer. Validates: Requirements 3.6, 4.4
    fc.assert(
      fc.property(validDocument, fc.constantFrom(...PAPERS), (document, paper) => {
        const before = structuredClone(document);
        const first = previewDocument(document, paper.mm);
        const second = previewDocument(document, paper.mm);
        expect(document).toEqual(before);
        expect(second).toEqual(first);
      }),
      { numRuns: 100 },
    );
  });

  it("Property 6: An invalid document gives no picture", () => {
    // Feature: mcp-server, Property 6: An invalid document gives no picture. Validates: Requirements 3.4
    fc.assert(
      fc.property(badPartDocument, fc.constantFrom(...PAPERS), ({ document, index }, paper) => {
        const preview = previewDocument(document, paper.mm);
        expect(preview.ok).toBe(false);
        if (preview.ok) return;
        expect(preview.answer.result).toBe("invalid");
        expect(preview.answer.errors.some((error) => error.path[0] === "parts" && error.path[1] === index)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
});
