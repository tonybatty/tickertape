import type { Bitmap, CutMark, ReceiptDocument } from "@tickertape/core";
import { computed, ref, shallowRef, type ComputedRef, type Ref } from "vue";
import { CUT_MS, stepShares } from "../feed-step.js";
import { initialJob, type JobState } from "../job.js";
import { withPrintWidth, type WebDeviceProfile } from "../profile.js";
import { printerSound, type PrinterSound } from "./printer-sound.js";
import { runJob } from "../run-job.js";
import { rulerReading } from "../ruler.js";
import { saveBytes, savePng, type Downloader, type SaveResult } from "../save.js";
import { createScreenPrinter, type ScreenPrinter } from "../screen-printer.js";
import { loadSettings, saveSettings, type StorageLike } from "../settings.js";
import { detectSupport } from "../support.js";
import type { Clock, Surface } from "../surface.js";
import type { Transport } from "../transport.js";
import type { UsbLike } from "../usb-like.js";
import { createUsbTransport } from "../usb-transport.js";

// The one hook (browser-printing, Requirement 16). It holds the Job_State, the profile, the Slip
// and the Transport in use, and uses Vue `ref` only to make them reactive. Every decision comes
// from the core. It never imports the DOM entry: the page passes in the Surface, the Clock, the
// Downloader, the storage and `reducedMotion`.

export interface UsePrintingOptions {
  /** A document, or a function that makes one for the profile in use (a document of pieces is expanded per paper). */
  document: ReceiptDocument | ((profile: WebDeviceProfile) => ReceiptDocument);
  profile: WebDeviceProfile;
  appName: string;
  /** What the browser offers. `usb` is `navigator.usb` in a page. */
  env: { usb?: unknown; isSecureContext?: boolean };
  /** Called at each print to get the Surface that the Screen_Printer draws on. */
  surface: () => Surface;
  clock: Clock;
  storage?: StorageLike;
  downloader?: Downloader;
  now?: () => Date;
  /** Passed unchanged to the Screen_Printer. The page gives `browserReducedMotion`. */
  reducedMotion?: () => boolean;
  /** The printer sound (printer-sound spec). Absent means the page's shared setting, off until the visitor turns it on. */
  sound?: Pick<PrinterSound, "step" | "cut">;
}

interface Slip {
  bitmap: Bitmap;
  bytes: Uint8Array;
  plainText: string;
}

export interface Printing {
  job: Ref<JobState>;
  profile: Ref<WebDeviceProfile>;
  canPrint: ComputedRef<boolean>;
  /** True once a receipt has appeared. */
  receiptShown: ComputedRef<boolean>;
  plainText: ComputedRef<string>;
  /** True when the paper is not moving, so a PNG is whole. */
  stopped: ComputedRef<boolean>;
  afterCancel: Ref<boolean>;
  reading: ComputedRef<{ lengthCm: number; inkMetres: number } | null>;
  print(): Promise<JobState>;
  /** Print now: the allowed printer, never the chooser, else the screen with `fallbackNote` set. */
  printNow(): Promise<JobState>;
  /** True when printNow could not use a real printer, so the page says so. */
  fallbackNote: Ref<boolean>;
  /** True while a job prints on the screen and through its cut: the press shows as a window (press-slot). Never for reduced motion, a real printer or a failed job. */
  windowing: Ref<boolean>;
  /** True for the 900 ms cut that ends a successful screen job. */
  cutting: Ref<boolean>;
  connect(): Promise<JobState>;
  connectAny(): Promise<JobState>;
  tearOff(): boolean;
  /** True from a successful tearOff until the next print on the screen. */
  slipTorn: Ref<boolean>;
  /** The screen's stubs: what the ScreenPrinter Control tears off with a tap (stub-additions, Requirement 5.8). */
  stubs: { tearPoints(): readonly CutMark[]; tearOffAt(index: number): boolean };
  /** Ends the feed on the screen. False when nothing was feeding or a printer is in use. */
  finishFeed(): boolean;
  savePng(): SaveResult;
  saveBytes(): SaveResult;
  setPaper(paperMm: 58 | 80, printWidth: number): void;
}

export function usePrinting(o: UsePrintingOptions): Printing {
  // The shared sound setting is kept where the page keeps its settings (printer-sound, Requirement 1.5).
  if (o.sound === undefined) printerSound().useStorage(o.storage);
  const profile = ref<WebDeviceProfile>(o.storage === undefined ? o.profile : loadSettings(o.storage, o.appName, o.profile)) as Ref<WebDeviceProfile>;
  const job = ref<JobState>(initialJob()) as Ref<JobState>;
  const slip = shallowRef<Slip | null>(null);
  const afterCancel = ref(false);
  const slipTorn = ref(false);
  const fallbackNote = ref(false);
  const windowing = ref(false);
  const cutting = ref(false);
  /** Counts the jobs, so the end of an old cut does not close the window of a new job. */
  let jobs = 0;
  const canPrint = computed(() => detectSupport(o.env).canPrint);

  let screen: ScreenPrinter | undefined;
  /** The printer chosen by a finished connect. Null means the screen. */
  let usb: Transport | null = null;
  /** The Transport of the Job that is running, or the last one. */
  let active: Transport | undefined;

  async function run(transport: Transport): Promise<JobState> {
    active = transport;
    return runJob({
      document: typeof o.document === "function" ? o.document(profile.value) : o.document,
      profile: profile.value,
      transport,
      onState: (state) => {
        if (transport === screen && state.kind === "done") sound().cut();
        // Set before the job state, so a page that watches the job sees the cut already running.
        if (transport === screen && windowing.value) {
          if (state.kind === "done") {
            cutting.value = true;
            const mine = jobs;
            void o.clock.sleep(CUT_MS).then(() => {
              if (mine !== jobs) return;
              cutting.value = false;
              windowing.value = false;
            });
          } else if (state.kind !== "drawing" && state.kind !== "sending") {
            windowing.value = false;
          }
        }
        job.value = state;
      },
      onReady: (ready) => {
        slip.value = { bitmap: ready.bitmap, bytes: ready.bytes, plainText: ready.plainText };
        // The marks go to the Screen_Printer before it opens, so a stub can be torn off once the paper stops.
        if (screen !== undefined && transport === screen) {
          screen.setCutMarks(ready.cuts);
          // The final height goes to the screen too, so the paper is made at that height and a long receipt feeds within the longest feed.
          screen.setTotalRows(ready.bitmap.height);
          screen.setBlackShares(stepShares(ready.bitmap));
        }
      },
    });
  }

  // A sound that throws never stops a job.
  const sound = (): Pick<PrinterSound, "step" | "cut"> => ({
    step: (share, ms) => {
      try {
        (o.sound ?? printerSound()).step(share, ms);
      } catch {
        // no sound
      }
    },
    cut: () => {
      try {
        (o.sound ?? printerSound()).cut();
      } catch {
        // no sound
      }
    },
  });

  const reduced = (): boolean => {
    try {
      return o.reducedMotion?.() === true;
    } catch {
      return false;
    }
  };

  function printOnScreen(): Promise<JobState> {
    slipTorn.value = false;
    jobs += 1;
    cutting.value = false;
    // Asked once per job, so the window and the printer agree.
    const still = reduced();
    windowing.value = !still;
    screen = createScreenPrinter({
      surface: o.surface(),
      profile: profile.value,
      clock: o.clock,
      reducedMotion: () => still,
      onStep: (share, ms) => sound().step(share, ms),
    });
    return run(screen);
  }

  async function connectWith(anyDevice: boolean): Promise<JobState> {
    if (!detectSupport(o.env).canPrint) return job.value;
    const transport = createUsbTransport({ usb: o.env.usb as UsbLike, profile: profile.value, anyDevice });
    active = transport;
    const state = await run(transport);
    afterCancel.value = state.kind === "no-printer-chosen";
    // The printer stays in use only when it took the whole receipt.
    usb = state.kind === "done" ? transport : null;
    return state;
  }

  async function printNow(): Promise<JobState> {
    fallbackNote.value = false;
    if (detectSupport(o.env).canPrint) {
      // Any allowed device, no chooser. runJob closes the device when it ends, so nothing stays held.
      const transport = createUsbTransport({ usb: o.env.usb as UsbLike, profile: profile.value, anyDevice: true, chooser: false });
      active = transport;
      const state = await run(transport);
      usb = null;
      if (state.kind === "done") return state;
    }
    fallbackNote.value = true;
    return printOnScreen();
  }

  const date = (): Date => (o.now ?? (() => new Date()))();
  const downloads = (): { downloader: Downloader; profile: WebDeviceProfile; now: Date } | undefined =>
    o.downloader === undefined ? undefined : { downloader: o.downloader, profile: profile.value, now: date() };

  return {
    job,
    profile,
    canPrint,
    receiptShown: computed(() => slip.value !== null),
    plainText: computed(() => slip.value?.plainText ?? ""),
    stopped: computed(() => job.value.kind !== "drawing" && job.value.kind !== "sending"),
    afterCancel,
    reading: computed(() => {
      const s = slip.value;
      return s === null ? null : rulerReading(s.bitmap, s.bitmap.height, profile.value.printer.dotsPerMm);
    }),

    printNow,
    fallbackNote,
    windowing,
    cutting,
    print: () => (usb === null ? printOnScreen() : run(usb)),
    connect: () => connectWith(false),
    connectAny: () => connectWith(true),

    slipTorn,
    tearOff: () => {
      const torn = screen?.tearOff() ?? false;
      if (torn) slipTorn.value = true;
      return torn;
    },
    stubs: {
      tearPoints: () => (active !== undefined && active === screen ? screen.tearPoints() : []),
      tearOffAt: (index) => (active !== undefined && active === screen ? screen.tearOffAt(index) : false),
    },

    finishFeed(): boolean {
      if (active === undefined || active.id !== "screen" || screen === undefined) return false;
      return screen.finishFeed();
    },

    savePng(): SaveResult {
      const deps = downloads();
      if (slip.value === null || deps === undefined) return { ok: false, reason: "write-failed" };
      return savePng(slip.value.bitmap, deps);
    },
    saveBytes(): SaveResult {
      const deps = downloads();
      if (slip.value === null || deps === undefined) return { ok: false, reason: "write-failed" };
      return saveBytes(slip.value.bytes, deps);
    },

    setPaper(paperMm, printWidth): void {
      const sized = withPrintWidth(profile.value, printWidth);
      if (!sized.ok) return;
      profile.value = { ...sized.profile, web: { ...sized.profile.web, paperMm } };
      usb = null;
      if (o.storage !== undefined) saveSettings(o.storage, o.appName, profile.value);
    },
  };
}
