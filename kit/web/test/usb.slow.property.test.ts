import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { arbDocument, arbProfile } from "./screen-helpers.js";
import { runOverUsb } from "./usb-helpers.js";

// Feature: browser-printing, Property 21: A slow device gets every byte in order
// Validates: Requirements 13.1, 13.8

describe("a slow device", () => {
  test("Property 21: A slow device gets every byte in order, every byte arrives in order and no two writes overlap", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, fc.integer({ min: 0, max: 50 }), async (document, profile, slowMs) => {
        const run = await runOverUsb({ document, profile, fake: { slowMs } });
        expect(run.state).toEqual({ kind: "done" });
        expect(run.fake.received()).toEqual(run.bytes);
        expect(run.fake.maxConcurrent()).toBeLessThanOrEqual(1);
        const writes = run.fake.log.filter((l) => l.startsWith("transferOut")).length;
        expect(run.clock.sleeps.length).toBe(slowMs > 0 ? writes : 0);
      }),
      { numRuns: 100 },
    );
  });
});
