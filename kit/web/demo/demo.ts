import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { MUNBYN_ITPP047, controlsVisible, type Clock, type ControlName, type Downloader, type JobState, type StorageLike, type Surface } from "@tickertape/web";
import { browserReducedMotion } from "@tickertape/web/dom";
import { usePrinting, type Printing } from "@tickertape/web/vue";

// The demo's flow. It holds no DOM access: the page gives it a Surface, a Clock and what the
// browser offers (browser-printing, Requirement 19).

const plain = (text: string) => [{ text, bold: false }];

/** A small receipt built from layout parts: a title, a few lines, a bar and a cut. */
export const sampleDocument = {
  version: CURRENT_VERSION,
  parts: [
    { name: "textLine", text: [{ text: "TICKERTAPE DEMO", bold: true }] },
    { name: "textLine", text: plain("This receipt was drawn in your browser.") },
    { name: "blankLine" },
    { name: "textLine", text: plain("Tap the paper to finish the feed.") },
    { name: "textLine", text: plain("Busy-ness today:") },
    { name: "bar", value: 60 },
    { name: "bar", value: -30 },
    { name: "blankLine" },
    { name: "textLine", text: plain("Thank you for looking.") },
    { name: "cut" },
  ],
} as unknown as ReceiptDocument;

export interface DemoDeps {
  surface: Surface;
  clock: Clock;
  /** What the browser offers: `navigator.usb` and `isSecureContext`. */
  env: { usb?: unknown; isSecureContext?: boolean };
  storage?: StorageLike;
  downloader?: Downloader;
  /** True only in a development build. */
  developer?: boolean;
}

export interface Demo {
  printing: Printing;
  print(): Promise<JobState>;
  controlsVisible(): Record<ControlName, boolean>;
}

export function startDemo(deps: DemoDeps): Demo {
  const printing = usePrinting({
    document: sampleDocument,
    profile: MUNBYN_ITPP047,
    appName: "tickertape-demo",
    env: deps.env,
    surface: () => deps.surface,
    clock: deps.clock,
    ...(deps.storage !== undefined ? { storage: deps.storage } : {}),
    ...(deps.downloader !== undefined ? { downloader: deps.downloader } : {}),
    reducedMotion: browserReducedMotion,
  });
  return {
    printing,
    print: () => printing.print(),
    controlsVisible: () =>
      controlsVisible({
        receiptShown: printing.receiptShown.value,
        canPrint: printing.canPrint.value,
        job: printing.job.value,
        slipExists: printing.receiptShown.value,
        developer: deps.developer === true,
      }),
  };
}
