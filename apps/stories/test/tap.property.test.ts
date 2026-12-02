import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { afterJob, nextAfterTap, type Pending } from "../src/tap.js";

// Feature: story-dispenser, Property 9: The last tap wins. Validates: Requirements 2.3, 2.4
describe("Property 9: The last tap wins", () => {
  it("starts at once with no job, queues during a job, and prints the last queued shelf after it, failed or not", () => {
    const shelf = fc.constantFrom(1 as const, 3 as const, 5 as const);
    // One job: the taps that come while it runs, then whether it ends in `failed` or in `done`.
    const job = fc.record({ taps: fc.array(shelf, { maxLength: 8 }), jobFails: fc.boolean() });
    fc.assert(
      fc.property(fc.array(fc.tuple(shelf, fc.boolean()), { maxLength: 30 }), fc.array(job, { minLength: 1, maxLength: 5 }), (idle, jobs) => {
        // A tap with no job running starts that shelf and queues nothing.
        for (const [s] of idle) expect(nextAfterTap(false, s)).toEqual({ start: s });
        let pending: Pending = null;
        for (const { taps, jobFails } of jobs) {
          let lastDuringJob: Pending = null;
          for (const s of taps) {
            const result = nextAfterTap(true, s);
            expect(result).toEqual({ queue: s, finishFeed: true });
            if ("queue" in result) pending = result.queue;
            lastDuringJob = s;
          }
          // The job ends. A failed job ends the same way as a finished one: the last queued shelf still prints.
          const after = afterJob(pending);
          expect(after).toEqual(lastDuringJob === null ? null : { start: lastDuringJob });
          if (jobFails) expect(after).toEqual(afterJob(lastDuringJob));
          pending = null; // the root component clears `pending` once it has acted
        }
      }),
      { numRuns: 100 },
    );
  });
});
