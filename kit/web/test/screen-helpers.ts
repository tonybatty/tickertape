import type { Bitmap, ReceiptDocument } from "@tickertape/core";
import { CURRENT_VERSION } from "@tickertape/core";
import fc from "fast-check";
import {
  GENERIC_58MM,
  MUNBYN_ITPP047,
  createScreenPrinter,
  paperFromBytes,
  runJob,
  toEscposProfile,
  withPrintWidth,
  type Clock,
  type JobState,
  type ScreenPrinter,
  type SendResult,
  type Transport,
  type WebDeviceProfile,
} from "../src/index.js";
import { stepShares } from "../src/index.js";
import { createMemorySurface, type MemorySurface } from "./memory-surface.js";

// Shared helpers for the Screen_Printer tests.

const word = fc.stringMatching(/^[A-Za-z0-9]{1,10}$/);
const line = fc.array(word, { minLength: 1, maxLength: 8 }).map((words) => words.join(" "));

/** Small receipts of text lines and blank lines. */
export const arbDocument: fc.Arbitrary<ReceiptDocument> = fc
  .array(fc.oneof({ weight: 5, arbitrary: line.map((text) => ({ name: "textLine", text: [{ text, bold: false }] })) }, { weight: 1, arbitrary: fc.constant({ name: "blankLine" }) }), {
    minLength: 1,
    maxLength: 12,
  })
  .map((parts) => ({ version: CURRENT_VERSION, parts }) as unknown as ReceiptDocument);

export interface ProfileOptions {
  width?: 384 | 512 | 576;
  chunkBytes?: number;
  feedDotsPerSecond?: number;
}

/** A Web_Device_Profile at a print width, with its `web` block changed where asked. */
export function webProfile(o: ProfileOptions = {}): WebDeviceProfile {
  const base = o.width === 384 ? GENERIC_58MM : MUNBYN_ITPP047;
  const sized = withPrintWidth(base, o.width ?? base.printer.printHeadWidth);
  if (!sized.ok) throw new Error(sized.error.message);
  return {
    ...sized.profile,
    web: {
      ...sized.profile.web,
      ...(o.chunkBytes !== undefined ? { chunkBytes: o.chunkBytes } : {}),
      ...(o.feedDotsPerSecond !== undefined ? { feedDotsPerSecond: o.feedDotsPerSecond } : {}),
    },
  };
}

export const arbProfile: fc.Arbitrary<WebDeviceProfile> = fc
  .record({
    width: fc.constantFrom(384 as const, 512 as const, 576 as const),
    chunkBytes: fc.integer({ min: 128, max: 4000 }),
    feedDotsPerSecond: fc.integer({ min: 50, max: 5000 }),
  })
  .map((o) => webProfile(o));

/** The Paper_Rows of the first `consumed` bytes. */
export function paperRows(bytes: Uint8Array, consumed: number, profile: WebDeviceProfile): number {
  const device = toEscposProfile(profile);
  if (!device.ok) throw new Error(device.error.message);
  const paper = paperFromBytes(bytes, consumed, device.profile);
  if (!paper.ok) throw new Error(paper.error.message);
  return paper.bitmap === null ? 0 : paper.bitmap.height;
}

export interface Printed {
  state: JobState;
  bitmap: Bitmap;
  bytes: Uint8Array;
  plainText: string;
  printer: ScreenPrinter;
  surface: MemorySurface;
  sends: SendResult[];
  /** True when `onReady` had already reported before the first `send`. */
  readyBeforeFirstSend: boolean;
  /** Every Job_State `runJob` reported, in order. */
  stateLog: JobState[];
}

/** Runs one Job through `runJob` and a Screen_Printer over a Memory_Surface. `wrap` can stand between them. */
export async function printDocument(o: {
  document: ReceiptDocument;
  profile: WebDeviceProfile;
  clock: Clock;
  reducedMotion?: () => boolean;
  /** Called on the printer before the Job starts. */
  prepare?: (printer: ScreenPrinter, surface: MemorySurface) => void;
  /** Gives the printer the final rows when the job is ready, as `usePrinting` does (press-feeding). */
  totalRows?: boolean;
  /** Gives the printer the finished receipt, as `usePrinting` does, so the screen feeds in reverse (downward-feed spec). */
  finalBitmap?: boolean;
  /** Replaces the Transport that `runJob` sees. */
  wrap?: (printer: ScreenPrinter) => Transport;
}): Promise<Printed> {
  const surface = createMemorySurface();
  const printer = createScreenPrinter({
    surface,
    profile: o.profile,
    clock: o.clock,
    ...(o.reducedMotion !== undefined ? { reducedMotion: o.reducedMotion } : {}),
  });
  o.prepare?.(printer, surface);
  const sends: SendResult[] = [];
  let ready: { bitmap: Bitmap; bytes: Uint8Array; plainText: string } | undefined;
  let readyBeforeFirstSend = false;
  const inner: Transport = o.wrap?.(printer) ?? printer;
  const recording: Transport = {
    id: inner.id,
    open: () => inner.open(),
    async send(chunk) {
      if (sends.length === 0) readyBeforeFirstSend = ready !== undefined;
      const result = await inner.send(chunk);
      sends.push(result);
      return result;
    },
    close: () => inner.close(),
  };
  const stateLog: JobState[] = [];
  const state = await runJob({
    document: o.document,
    profile: o.profile,
    transport: recording,
    onState: (s) => void stateLog.push(s),
    onReady: (r) => {
      ready = r;
      if (o.finalBitmap === true) printer.setFinalBitmap(r.bitmap);
      if (o.totalRows === true) {
        printer.setTotalRows(r.bitmap.height);
        printer.setBlackShares(stepShares(r.bitmap));
      }
    },
  });
  if (ready === undefined) throw new Error("The job never got ready.");
  return { state, ...ready, printer, surface, sends, readyBeforeFirstSend, stateLog };
}

/** Rejects when `work` does not finish in `ms`, so a hang fails a test and does not stall the run. */
export async function withTimeout<T>(work: Promise<T>, ms = 5000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const hang = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`The job did not finish in ${ms} ms.`)), ms);
  });
  try {
    return await Promise.race([work, hang]);
  } finally {
    clearTimeout(timer);
  }
}
