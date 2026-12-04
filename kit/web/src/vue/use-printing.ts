import type { Bitmap, CutMark, ReceiptDocument } from "@tickertape/core";
import { computed, ref, shallowRef, type ComputedRef, type Ref } from "vue";
import { CUT_MS, stepShares } from "../feed-step.js";
import { initialJob, type JobState } from "../job.js";
import { choiceFor, loadChoice, lookupPrinter, printerKey, saveChoice } from "../known-printers.js";
import { withPrintWidth, type WebDeviceProfile } from "../profile.js";
import { runJob } from "../run-job.js";
import { rulerReading } from "../ruler.js";
import { saveBytes, savePng, type Downloader, type SaveResult } from "../save.js";
import { createScreenPrinter, type ScreenPrinter } from "../screen-printer.js";
import { loadSettings, saveSettings, type StorageLike } from "../settings.js";
import { detectSupport } from "../support.js";
import type { Clock, Surface } from "../surface.js";
import type { Transport } from "../transport.js";
import type { UsbLike } from "../usb-like.js";
import { findDevice } from "../usb-find.js";
import type { UsbDeviceLike } from "../usb-like.js";
import { createUsbTransport } from "../usb-transport.js";

// The one hook (browser-printing, Requirement 16). It holds the Job_State, the profile, the Slip
// and the Transport in use, and uses Vue `ref` only to make them reactive. Every decision comes
// from the core. It never imports the DOM entry: the page passes in the Surface, the Clock, the
// Downloader, the storage and `reducedMotion`.

export interface UsePrintingOptions {
  /** A document, or a function that makes one for the profile in use (a document of pieces is expanded per paper). */
  document: ReceiptDocument | ((profile: WebDeviceProfile) => ReceiptDocument);
  profile: WebDeviceProfile;
  /** Not used for the printer setting any more: the site, the Story dispenser and the Morning Paper share one key. */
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
}

/** The 2 cm width test: two bars that fill the print area, so both edges of the paper mark where the print area ends. */
const WIDTH_TEST = {
  version: 1,
  parts: [
    { name: "textLine", text: [{ text: "Width test", bold: true }] },
    { name: "bar", value: 1 },
    { name: "bar", value: 1 },
    { name: "textLine", text: [{ text: "Both ends of the bars should show.", bold: false }] },
  ],
} as unknown as ReceiptDocument;

interface Slip {
  bitmap: Bitmap;
  bytes: Uint8Array;
  plainText: string;
}

/** The printer a visitor connected (printer-settings spec). `recognised` is the known printer's name, or "" when none matched. */
export interface ConnectedPrinter {
  name: string;
  key: string;
  recognised: string;
}

export interface Printing {
  /** The connected printer, or null while the screen is in use. */
  printer: Ref<ConnectedPrinter | null>;
  /** True while a connected printer is not known and has no remembered paper: the page asks "Which paper is in your printer?" and Print waits. */
  needsPaper: Ref<boolean>;
  /** Answers the question: sets the paper and width and remembers them for this printer. */
  choosePaper(paperMm: 58 | 80): void;
  /** Prints the 2 cm width test strip to the connected printer. Does nothing without one. */
  widthTest(): Promise<JobState>;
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
  /** Takes the last receipt off the screen paper at once, when the next print will go to the screen. A page that waits before it prints (the Morning Paper fetches first) calls it when Print is pressed. */
  clearSlip(): void;
  /** Print now: the allowed printer, never the chooser, else the screen with `fallbackNote` set. */
  printNow(): Promise<JobState>;
  /** True when printNow could not use a real printer, so the page says so. */
  fallbackNote: Ref<boolean>;
  /** True while a job prints on the screen and through its cut: the press shows as a window (press-slot). Never for reduced motion, a real printer or a failed job. */
  feeding: Ref<boolean>;
  /** True for the 900 ms cut that ends a successful screen job. */
  cutting: Ref<boolean>;
  /** Finds and holds a printer. It never prints a byte (print-controls spec, Requirement 1.1). */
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
  const profile = ref<WebDeviceProfile>(o.storage === undefined ? o.profile : loadSettings(o.storage, o.profile)) as Ref<WebDeviceProfile>;
  /** Takes the shared printer setting as it is now, so a change made in another tab applies at the next print. */
  function refreshSetting(): void {
    if (o.storage === undefined) return;
    const now = loadSettings(o.storage, profile.value);
    if (now.web.paperMm !== profile.value.web.paperMm || now.printer.paperWidth !== profile.value.printer.paperWidth) profile.value = now;
  }
  if (o.storage !== undefined) {
    // The event fires in the other tabs of the same origin, so the shown paper follows a change made elsewhere.
    (globalThis as { addEventListener?: (type: string, fn: () => void) => void }).addEventListener?.("storage", refreshSetting);
  }
  const job = ref<JobState>(initialJob()) as Ref<JobState>;
  const slip = shallowRef<Slip | null>(null);
  const afterCancel = ref(false);
  const slipTorn = ref(false);
  const fallbackNote = ref(false);
  const feeding = ref(false);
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
        // Set before the job state, so a page that watches the job sees the cut already running.
        if (transport === screen && feeding.value) {
          if (state.kind === "done") {
            cutting.value = true;
            const mine = jobs;
            void o.clock.sleep(CUT_MS).then(() => {
              if (mine !== jobs) return;
              cutting.value = false;
              feeding.value = false;
            });
          } else if (state.kind !== "drawing" && state.kind !== "sending") {
            feeding.value = false;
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
          // The screen feeds the finished receipt from the bottom up. The bytes the printer sends stay top to bottom.
          screen.setFinalBitmap(ready.bitmap);
        }
      },
    });
  }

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
    feeding.value = !still;
    screen = createScreenPrinter({
      surface: o.surface(),
      profile: profile.value,
      clock: o.clock,
      reducedMotion: () => still,
    });
    return run(screen);
  }

  const printer = ref<ConnectedPrinter | null>(null);
  const needsPaper = ref(false);

  async function connectWith(anyDevice: boolean): Promise<JobState> {
    if (!detectSupport(o.env).canPrint) return job.value;
    const found = await findDevice(o.env.usb as UsbLike, { anyDevice });
    afterCancel.value = !found.ok && found.reason === "no-printer-chosen";
    if (!found.ok) {
      job.value = found.reason === "no-printer-chosen" ? { kind: "no-printer-chosen" } : { kind: "failed", reason: found.reason };
      return job.value;
    }
    const device: UsbDeviceLike = found.device;
    usb = createUsbTransport({ usb: o.env.usb as UsbLike, profile: profile.value, anyDevice: true, device });
    const key = printerKey(device);
    const known = lookupPrinter(device);
    const saved = loadChoice(o.storage, key);
    const choice = known !== null ? { paperMm: known.paperMm, printWidth: known.printWidth } : saved;
    printer.value = { name: device.productName ?? known?.name ?? "USB printer", key, recognised: known?.name ?? "" };
    needsPaper.value = choice === null;
    if (choice !== null) setPaperOnly(choice.paperMm, choice.printWidth);
    job.value = initialJob();
    return job.value;
  }

  function setPaperOnly(paperMm: 58 | 80, printWidth: number): void {
    const sized = withPrintWidth(profile.value, printWidth);
    if (!sized.ok) return;
    profile.value = { ...sized.profile, web: { ...sized.profile.web, paperMm } };
    if (o.storage !== undefined) saveSettings(o.storage, profile.value);
  }

  async function printNow(): Promise<JobState> {
    refreshSetting();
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
    feeding,
    cutting,
    printer,
    needsPaper,
    choosePaper(paperMm): void {
      const choice = choiceFor(paperMm);
      setPaperOnly(choice.paperMm, choice.printWidth);
      if (printer.value !== null) saveChoice(o.storage, printer.value.key, choice);
      needsPaper.value = false;
    },
    async widthTest(): Promise<JobState> {
      if (usb === null) return job.value;
      return runJob({ document: WIDTH_TEST, profile: profile.value, transport: usb, onState: () => {} });
    },
    // A connected printer that still needs its paper does not print: the question stays open.
    clearSlip: () => {
      if (usb === null) o.surface().clear();
    },
    print: () => (refreshSetting(), usb === null ? printOnScreen() : needsPaper.value ? Promise.resolve(job.value) : run(usb)),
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
      if (o.storage !== undefined) saveSettings(o.storage, profile.value);
      if (printer.value !== null) {
        saveChoice(o.storage, printer.value.key, { paperMm, printWidth: printWidth === 384 ? 384 : 576 });
        needsPaper.value = false;
      }
    },
  };
}
