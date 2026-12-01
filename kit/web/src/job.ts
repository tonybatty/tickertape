import type { FailureReason } from "./transport.js";

// The job state machine (browser-printing, Requirement 3). Pure: no clock, no I/O, no random values.

export type JobState =
  | { kind: "idle" }
  | { kind: "drawing" }
  | { kind: "sending"; accepted: number; total: number }
  | { kind: "done" }
  | { kind: "failed"; reason: FailureReason }
  | { kind: "no-printer-chosen" };

export type JobEvent =
  | { kind: "start" }
  | { kind: "drawn"; chunks: number }
  | { kind: "chunkAccepted" }
  | { kind: "chunkRefused"; reason: FailureReason }
  | { kind: "drawFailed" }
  | { kind: "chooserCancelled" }
  | { kind: "openFailed"; reason: FailureReason };

export function initialJob(): JobState {
  return { kind: "idle" };
}

/** An event that is not allowed in the current state returns the state unchanged. It never throws. */
export function step(state: JobState, event: JobEvent): JobState {
  switch (state.kind) {
    case "idle":
      return event.kind === "start" ? { kind: "drawing" } : state;
    case "drawing":
      if (event.kind === "drawFailed") return { kind: "failed", reason: "draw-failed" };
      if (event.kind === "drawn" && Number.isInteger(event.chunks) && event.chunks >= 1) {
        return { kind: "sending", accepted: 0, total: event.chunks };
      }
      return state;
    case "sending":
      if (event.kind === "chunkAccepted") {
        const accepted = state.accepted + 1;
        return accepted >= state.total ? { kind: "done" } : { kind: "sending", accepted, total: state.total };
      }
      if (event.kind === "chunkRefused" || event.kind === "openFailed") return { kind: "failed", reason: event.reason };
      if (event.kind === "chooserCancelled") return { kind: "no-printer-chosen" };
      return state;
    default:
      // done, failed and no-printer-chosen are final.
      return state;
  }
}
