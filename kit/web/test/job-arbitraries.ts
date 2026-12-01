import fc from "fast-check";
import type { FailureReason, JobEvent } from "../src/index.js";

export const reason: fc.Arbitrary<FailureReason> = fc.constantFrom<FailureReason>(
  "in-use",
  "unplugged",
  "write-failed",
  "wrong-device",
  "draw-failed",
);

export const eventArbitrary: fc.Arbitrary<JobEvent> = fc.oneof(
  { weight: 3, arbitrary: fc.constant<JobEvent>({ kind: "start" }) },
  { weight: 3, arbitrary: fc.integer({ min: -1, max: 4 }).map((chunks): JobEvent => ({ kind: "drawn", chunks })) },
  { weight: 8, arbitrary: fc.constant<JobEvent>({ kind: "chunkAccepted" }) },
  { weight: 1, arbitrary: reason.map((r): JobEvent => ({ kind: "chunkRefused", reason: r })) },
  { weight: 1, arbitrary: fc.constant<JobEvent>({ kind: "drawFailed" }) },
  { weight: 1, arbitrary: fc.constant<JobEvent>({ kind: "chooserCancelled" }) },
  { weight: 1, arbitrary: reason.map((r): JobEvent => ({ kind: "openFailed", reason: r })) },
);

