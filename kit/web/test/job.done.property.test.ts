import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { initialJob, step, type JobEvent, type JobState } from "../src/index.js";
import { eventArbitrary } from "./job-arbitraries.js";

// Feature: browser-printing, Property 1: A job is done only when every chunk was accepted
// Validates: Requirements 3.1, 3.3, 3.4, 3.7, 3.8

/** Mostly-legal sequences, so that `done` is reached often. */
const happyish: fc.Arbitrary<JobEvent[]> = fc
  .tuple(fc.integer({ min: 1, max: 4 }), fc.array(eventArbitrary, { maxLength: 6 }), fc.array(eventArbitrary, { maxLength: 6 }))
  .chain(([n, noise, tail]) =>
    fc.constantFrom(0, 1, 2).map((mode) => {
      const good: JobEvent[] = [
        { kind: "start" },
        { kind: "drawn", chunks: n },
        ...Array.from({ length: n }, (): JobEvent => ({ kind: "chunkAccepted" })),
      ];
      return mode === 0 ? good : mode === 1 ? [...good, ...tail] : [...noise, ...good, ...tail];
    }),
  );

const sequences = fc.oneof(fc.array(eventArbitrary, { maxLength: 14 }), happyish);

describe("Property 1: A job is done only when every chunk was accepted", () => {
  test("step never throws, and done needs start, drawn N, then exactly N chunkAccepted with no refusal", () => {
    fc.assert(
      fc.property(sequences, (events) => {
        let state: JobState = initialJob();
        for (let i = 0; i < events.length; i++) {
          state = step(state, events[i]!);
          if (state.kind !== "done") continue;

          // The first time the job is done is at event i.
          const start = events.findIndex((e) => e.kind === "start");
          expect(start).toBeGreaterThanOrEqual(0);
          const drawnAt = events.findIndex((e, j) => j > start && e.kind === "drawn" && e.chunks >= 1);
          expect(drawnAt).toBeGreaterThan(start);
          const drawn = events[drawnAt] as Extract<JobEvent, { kind: "drawn" }>;
          // No failed draw between start and drawn.
          expect(events.slice(start + 1, drawnAt).some((e) => e.kind === "drawFailed")).toBe(false);
          const window = events.slice(drawnAt + 1, i + 1);
          expect(window.filter((e) => e.kind === "chunkAccepted").length).toBe(drawn.chunks);
          for (const kind of ["chunkRefused", "openFailed", "chooserCancelled"]) {
            expect(window.some((e) => e.kind === kind), kind).toBe(false);
          }
          expect(events[i]!.kind).toBe("chunkAccepted");
          return;
        }
      }),
      { numRuns: 500 },
    );
  });

  test("a job that was never started is never done", () => {
    fc.assert(
      fc.property(fc.array(eventArbitrary.filter((e) => e.kind !== "start"), { maxLength: 12 }), (events) => {
        let state: JobState = initialJob();
        for (const event of events) state = step(state, event);
        expect(state).toEqual({ kind: "idle" });
      }),
      { numRuns: 100 },
    );
  });
});
