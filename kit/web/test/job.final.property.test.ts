import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { initialJob, step, type JobEvent, type JobState } from "../src/index.js";
import { eventArbitrary, reason } from "./job-arbitraries.js";

// Feature: browser-printing, Property 2: Failed, done and no printer chosen are final
// Validates: Requirements 3.5, 3.6

const sequences = fc.array(eventArbitrary, { maxLength: 14 });

function run(events: readonly JobEvent[]): JobState[] {
  const states: JobState[] = [initialJob()];
  for (const event of events) states.push(step(states[states.length - 1]!, event));
  return states;
}

describe("Property 2: Failed, done and no printer chosen are final", () => {
  test("from done, failed and no-printer-chosen every event returns an equal state", () => {
    fc.assert(
      fc.property(sequences, fc.array(eventArbitrary, { minLength: 1, maxLength: 6 }), (events, more) => {
        for (const state of run(events)) {
          if (state.kind !== "done" && state.kind !== "failed" && state.kind !== "no-printer-chosen") continue;
          for (const event of more) expect(step(state, event)).toEqual(state);
        }
      }),
      { numRuns: 300 },
    );
  });

  test("the three final states are each reached, so the test above is not empty", () => {
    const failed = run([{ kind: "start" }, { kind: "drawn", chunks: 2 }, { kind: "chunkRefused", reason: "unplugged" }]);
    const cancelled = run([{ kind: "start" }, { kind: "drawn", chunks: 2 }, { kind: "chooserCancelled" }]);
    const done = run([{ kind: "start" }, { kind: "drawn", chunks: 1 }, { kind: "chunkAccepted" }]);
    expect(failed.at(-1)).toEqual({ kind: "failed", reason: "unplugged" });
    expect(cancelled.at(-1)).toEqual({ kind: "no-printer-chosen" });
    expect(done.at(-1)).toEqual({ kind: "done" });
  });

  test("a cancelled chooser never gives failed, and a refusal never gives no-printer-chosen", () => {
    fc.assert(
      fc.property(sequences, reason, (events, why) => {
        for (const state of run(events)) {
          const cancelled = step(state, { kind: "chooserCancelled" });
          if (state.kind !== "failed") expect(cancelled.kind).not.toBe("failed");
          const refused = step(state, { kind: "chunkRefused", reason: why });
          if (state.kind !== "no-printer-chosen") expect(refused.kind).not.toBe("no-printer-chosen");
        }
      }),
      { numRuns: 300 },
    );
  });
});
