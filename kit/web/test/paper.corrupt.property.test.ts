import { PROFILE_80MM, escposDriver } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { paperFromBytes } from "../src/index.js";
import { arbBitmapOfWidth, escposProfile } from "./arbitraries.js";

// Feature: browser-printing, Property 7: Corrupt bytes give a failure and not a throw
// Validates: Requirement 5.7

const profile = escposProfile(PROFILE_80MM, 576, 255, [0x1b, 0x70]);

function check(bytes: Uint8Array, consumed: number): void {
  const paper = paperFromBytes(bytes, consumed, profile);
  if (!paper.ok) {
    expect(paper.error.offset).toBeDefined();
    expect(paper.error.offset!).toBeGreaterThanOrEqual(0);
    expect(paper.error.offset!).toBeLessThan(Math.max(1, Math.min(consumed, bytes.length)));
  }
}

describe("Property 7: Corrupt bytes give a failure and not a throw", () => {
  test("one byte changed in a valid job", () => {
    fc.assert(
      fc.property(arbBitmapOfWidth(576, 40), fc.nat(), fc.integer({ min: 0, max: 255 }), (bitmap, where, value) => {
        const encoded = escposDriver.encode({ receipts: [bitmap] }, profile);
        if (!encoded.ok) throw new Error("encode failed");
        const bytes = encoded.outputs[0]!.slice();
        bytes[where % bytes.length] = value;
        check(bytes, bytes.length);
      }),
      { numRuns: 100 },
    );
  });

  test("the end of a valid job cut off", () => {
    fc.assert(
      fc.property(arbBitmapOfWidth(576, 40), fc.nat(), (bitmap, keep) => {
        const encoded = escposDriver.encode({ receipts: [bitmap] }, profile);
        if (!encoded.ok) throw new Error("encode failed");
        const bytes = encoded.outputs[0]!.slice(0, keep % encoded.outputs[0]!.length);
        check(bytes, bytes.length);
      }),
      { numRuns: 100 },
    );
  });

  test("random bytes, and random bytes after a valid start", () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 300 }), fc.boolean(), fc.nat(400), (random, validStart, consumed) => {
        const bytes = validStart ? Uint8Array.from([0x1b, 0x40, 0x1b, 0x70, ...random]) : random;
        check(bytes, consumed);
      }),
      { numRuns: 100 },
    );
  });

  test("a consumed value that is not a whole number in range does not throw", () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 50 }), fc.double(), (bytes, consumed) => {
        expect(() => paperFromBytes(bytes, consumed, profile)).not.toThrow();
      }),
      { numRuns: 100 },
    );
  });
});
