import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { splitChunks } from "../src/index.js";

// Feature: browser-printing, Property 3: Chunks rebuild the bytes
// Validates: Requirements 2.4, 2.5

describe("Property 3: Chunks rebuild the bytes", () => {
  test("each chunk is at most chunkBytes, all but the last exactly that, and they join to the input", () => {
    fc.assert(
      fc.property(
        fc.uint8Array({ minLength: 1, maxLength: 20000 }),
        fc.integer({ min: 1, max: 5000 }),
        (bytes, chunkBytes) => {
          const result = splitChunks(bytes, chunkBytes);
          expect(result.ok).toBe(true);
          if (!result.ok) return;
          const { chunks } = result;
          expect(chunks.length).toBe(Math.ceil(bytes.length / chunkBytes));
          chunks.forEach((chunk, i) => {
            expect(chunk.length).toBeLessThanOrEqual(chunkBytes);
            if (i < chunks.length - 1) expect(chunk.length).toBe(chunkBytes);
            expect(chunk.length).toBeGreaterThan(0);
          });
          const joined = new Uint8Array(bytes.length);
          let at = 0;
          for (const chunk of chunks) {
            joined.set(chunk, at);
            at += chunk.length;
          }
          expect(joined).toEqual(bytes);
        },
      ),
      { numRuns: 100 },
    );
  });

  test("a chunkBytes that is not a whole number of 1 or more gives a failure and no chunks", () => {
    const bad = fc.oneof(
      fc.integer({ min: -5000, max: 0 }),
      fc.double({ min: 0.01, max: 5000, noNaN: true }).filter((n) => !Number.isInteger(n)),
      fc.constantFrom(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
    );
    fc.assert(
      fc.property(fc.uint8Array({ minLength: 1, maxLength: 200 }), bad, (bytes, chunkBytes) => {
        const result = splitChunks(bytes, chunkBytes);
        expect(result.ok).toBe(false);
        expect("chunks" in result).toBe(false);
        if (!result.ok) expect(result.error.field).toBe("chunkBytes");
      }),
      { numRuns: 100 },
    );
  });

  test("empty bytes give a failure and no chunks", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 5000 }), (chunkBytes) => {
        const result = splitChunks(new Uint8Array(0), chunkBytes);
        expect(result.ok).toBe(false);
        expect("chunks" in result).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});
