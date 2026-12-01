// The public entry of @tickertape/web. It holds no framework and no DOM.
// More exports are added as the parts are built: profiles, settings and support (task 3),
// screen text (task 4), and the rest after that.
export { initialJob, step } from "./job.js";
export type { JobEvent, JobState } from "./job.js";
export { FAILURE_REASONS, splitChunks, toEscposProfile } from "./transport.js";
export type { FailureReason, OpenResult, Result, SendResult, Transport, WebError, WebErrorCode } from "./transport.js";
