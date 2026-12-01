import { cutMarks, escposDriver, layout, partialCutRows, render, type Bitmap, type CutMark, type ReceiptDocument } from "@tickertape/core";
import { initialJob, step, type JobEvent, type JobState } from "./job.js";
import type { WebDeviceProfile } from "./profile.js";
import { splitChunks, toEscposProfile, type Transport } from "./transport.js";

// One Job (browser-printing, Requirements 2, 3 and 6): draw, encode, split, then send. It reports
// each event to the pure `step`. It does not know which Transport it has, and it does not know
// about finishFeed or reduced motion, so a skip cannot change what it sends.

export interface RunJobInput {
  document: ReceiptDocument;
  profile: WebDeviceProfile;
  transport: Transport;
  onState(state: JobState): void;
  /** Called once the bytes are ready and before the first `send`. */
  onReady?(ready: { bitmap: Bitmap; bytes: Uint8Array; plainText: string; cuts: readonly CutMark[] }): void;
}

/** Never throws. Always closes the Transport. Returns the final Job_State. */
export async function runJob(input: RunJobInput): Promise<JobState> {
  let state = initialJob();
  const emit = (event: JobEvent): void => {
    state = step(state, event);
    try {
      input.onState(state);
    } catch {
      // A callback that throws does not stop the job.
    }
  };

  try {
    emit({ kind: "start" });

    const prepared = prepare(input);
    if (prepared === undefined) {
      emit({ kind: "drawFailed" });
      return state;
    }
    try {
      input.onReady?.({ bitmap: prepared.bitmap, bytes: prepared.bytes, plainText: prepared.plainText, cuts: prepared.cuts });
    } catch {
      // A callback that throws does not stop the job.
    }
    emit({ kind: "drawn", chunks: prepared.chunks.length });

    const opened = await input.transport.open();
    if (!opened.ok) {
      emit(opened.reason === "no-printer-chosen" ? { kind: "chooserCancelled" } : { kind: "openFailed", reason: opened.reason });
      return state;
    }
    for (const chunk of prepared.chunks) {
      const sent = await input.transport.send(chunk);
      if (!sent.ok) {
        emit({ kind: "chunkRefused", reason: sent.reason });
        break;
      }
      emit({ kind: "chunkAccepted" });
    }
  } catch {
    // A Transport broke its contract. Say the write failed, and keep no raw error.
    emit({ kind: "chunkRefused", reason: "write-failed" });
  } finally {
    try {
      await input.transport.close();
    } catch {
      // close never needs to stop the result.
    }
  }
  return state;
}

function prepare(
  input: RunJobInput,
): { bitmap: Bitmap; bytes: Uint8Array; plainText: string; chunks: Uint8Array[]; cuts: CutMark[] } | undefined {
  try {
    const laid = layout(input.document, input.profile.printer);
    if (!laid.ok) return undefined;
    const drawn = render(laid.page, input.profile.printer);
    if (!drawn.ok) return undefined;
    const device = toEscposProfile(input.profile);
    if (!device.ok) return undefined;
    const cuts = cutMarks(laid.page);
    const encoded = escposDriver.encode({ receipts: [drawn.bitmap], cuts: [partialCutRows(cuts)] }, device.profile);
    if (!encoded.ok) return undefined;
    const bytes = encoded.outputs[0]!;
    const split = splitChunks(bytes, input.profile.web.chunkBytes);
    if (!split.ok) return undefined;
    return { bitmap: drawn.bitmap, bytes, plainText: laid.page.plainText, chunks: split.chunks, cuts };
  } catch {
    return undefined;
  }
}
