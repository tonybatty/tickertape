import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { afterJob, nextAfterTap, type Pending } from "../src/tap.js";

// Feature: story-dispenser, Property 9: The last tap wins. Validates: Requirements 2.3, 2.4
describe("Property 9: The last tap wins", () => {
  it("starts at once with no job, queues during a job, and prints the last queued shelf after it", () => {
    const shelf = fc.constantFrom(1 as const, 3 as const, 5 as const);
    fc.assert(
      fc.property(fc.array(fc.tuple(shelf, fc.boolean()), { maxLength: 30 }), fc.boolean(), (taps, jobFails) => {
        void jobFails; // a failed job ends the same way as a finished one
        let pending: Pending = null;
        let lastDuringJob: Pending = null;
        for (const [s, busy] of taps) {
          const result = nextAfterTap(busy, s);
          if (busy) {
            expect(result).toEqual({ queue: s, finishFeed: true });
            pending = s;
            lastDuringJob = s;
          } else {
            expect(result).toEqual({ start: s });
          }
        }
        expect(afterJob(pending)).toEqual(lastDuringJob === null ? null : { start: lastDuringJob });
      }),
      { numRuns: 100 },
    );
  });
});
