import type { ReceiptDocument } from "@tickertape/core";
import { GENERIC_58MM, controlsVisible, type Clock, type PrintWidth, type Surface } from "@tickertape/web";
import { BrowserNote, ErrorNotice, PaperPicker, PrinterConnect, PrinterStatus, ScreenPrinter, usePrinting } from "@tickertape/web/vue";
import type { Shelf } from "@tickertape/story-library";
import { defineComponent, h, nextTick, onMounted, ref, watch, type Component } from "vue";
import { chooseStory, type Choice, type Memory, type Offer, type Outcome } from "./choose.js";
import { printNowOutcome } from "./print-now.js";
import { buildReceipt } from "./receipt/index.js";
import { readerTextOf } from "./receipt/supplement.js";
import { loadMemory, loadSettings, saveMemory, saveSettings, type StorageLike } from "./settings.js";
import { settleTop } from "./settle.js";
import { SHELF_BUTTONS } from "./shelves.js";
import type { ShownStory } from "./story.js";
import { afterJob, nextAfterTap, type Pending } from "./tap.js";
import { KIT_TEXT, SCREEN_TEXT } from "./text.js";
import { Dock } from "./ui/dock.js";
import { FailureNotice } from "./ui/notice.js";
import { Cover } from "./ui/cover.js";
import { OfferNotice } from "./ui/offer.js";

/** How far below the top of the screen the top of the receipt settles, in pixels. */
export const SETTLE_GAP = 12;

/** Everything the page takes from outside, so a test can pass fakes. `main.ts` passes the real browser. */
export interface StoriesAppOptions {
  stories: readonly ShownStory[];
  storage: StorageLike | undefined;
  random: () => number;
  clock: Clock;
  env: { usb?: unknown; isSecureContext?: boolean };
  reducedMotion: () => boolean;
  /** Makes the Surface the screen printer draws on from the element the ScreenPrinter Control gives. */
  makeSurface?: (element: unknown) => Surface;
  /** Called after each tile is drawn, so the page can follow the feed. */
  clearDock?: () => void;
  /** Moves the page to `top`. */
  scrollTo?: (top: number, behavior: "auto" | "smooth") => void;
  /** The top of the receipt on the screen, and the page's current scroll. */
  measure?: () => { receiptTop: number; scrollTop: number };
  /** Print now (print-now spec). Set only when the address has print=now. `start` runs the job once and cleans the address. */
  printNow?: { shelf: Shelf; start: (run: () => Promise<unknown>) => Promise<unknown> };
}

type PrintPage = ReturnType<typeof usePrinting>;

export function createStoriesApp(options: StoriesAppOptions): Component {
  return defineComponent({
    name: "StoriesApp",
    setup() {
      const { stories, storage, random } = options;
      const darkTales = ref(loadSettings(storage).darkTales);
      let memory: Memory = loadMemory(storage, stories);
      const offer = ref<Offer | null>(null);
      const failed = ref(false);
      /** The story that is printing, shown as a cover until the job ends. */
      const cover = ref<ShownStory | null>(null);
      /** The story on the receipt. Its words are dots, so the text copy for screen readers is made from it. */
      const onReceipt = ref<ShownStory | null>(null);
      let prepared: ReceiptDocument | null = null;
      let pending: Pending = null;
      let current: Surface | undefined;

      // The screen printer is made at each print, so it draws on whatever Surface the page holds then.
      // The page does not follow the paper. When the window shows, it scrolls once so the whole press is above the dock.
      const surface: Surface = {
        begin: (info) => {
          current?.begin(info);
          void nextTick().then(() => options.clearDock?.());
        },
        paintTile: (index, tile, rows) => current?.paintTile(index, tile, rows),
        detach: () => current?.detach(),
        clear: () => current?.clear(),
        trim: (count) => current?.trim(count),
      };

      const printing: PrintPage = usePrinting({
        document: () => prepared as ReceiptDocument,
        profile: GENERIC_58MM,
        appName: "stories",
        env: options.env,
        surface: () => surface,
        clock: options.clock,
        reducedMotion: options.reducedMotion,
        ...(storage !== undefined ? { storage } : {}),
      });

      const isBusy = (): boolean => printing.job.value.kind === "drawing" || printing.job.value.kind === "sending";

      function printStory(story: ShownStory, now = false): Promise<unknown> {
        const built = buildReceipt(story, printing.profile.value.printer);
        if (!built.ok) {
          failed.value = true;
          return Promise.resolve();
        }
        failed.value = false;
        cover.value = story;
        onReceipt.value = story;
        prepared = built.document;
        const job = now ? printing.printNow() : printing.print();
        void job;
        return job;
      }

      function run(outcome: Outcome): void {
        if (outcome.kind === "offer") {
          offer.value = outcome.offer;
          return;
        }
        memory = outcome.memory;
        saveMemory(storage, memory);
        void printStory(outcome.story);
      }

      /** The shelf as if tapped, no click. An offer takes its first choice. Prints once with printNow. */
      function printNowShelf(shelf: Shelf): Promise<unknown> {
        const outcome = printNowOutcome({ stories, shelf, darkTales: darkTales.value, memory, random });
        if (outcome.kind === "offer") return Promise.resolve();
        memory = outcome.memory;
        saveMemory(storage, memory);
        return printStory(outcome.story, true);
      }

      onMounted(() => {
        const auto = options.printNow;
        if (auto !== undefined) void auto.start(() => printNowShelf(auto.shelf));
      });

      function startShelf(shelf: Shelf): void {
        offer.value = null;
        run(chooseStory({ stories, shelf, darkTales: darkTales.value, memory, random }));
      }

      function onShelf(shelf: Shelf): void {
        const next = nextAfterTap(isBusy(), shelf);
        if ("queue" in next) {
          // The last tap wins: the feed ends now, and that shelf prints as soon as the job is over.
          pending = next.queue;
          printing.finishFeed();
          return;
        }
        startShelf(next.start);
      }

      function onChoose(choice: Choice): void {
        offer.value = null;
        run(chooseStory({ stories, shelf: choice.shelf, darkTales: choice.darkTales, memory, random }));
      }

      function onDark(value: boolean): void {
        darkTales.value = value;
        offer.value = null;
        saveSettings(storage, { darkTales: value });
      }

      function settle(): void {
        const where = options.measure?.();
        if (where === undefined) return;
        const top = settleTop({ receiptTop: where.receiptTop, scrollTop: where.scrollTop, gap: SETTLE_GAP });
        options.scrollTo?.(top, options.reducedMotion() ? "auto" : "smooth");
      }

      /** Settles at once, or when the window of the press has closed after the cut. */
      function settleAfterCut(): void {
        if (!printing.windowing.value) {
          void nextTick().then(settle);
          return;
        }
        const stop = watch(printing.windowing, (on) => {
          if (on) return;
          stop();
          void nextTick().then(settle);
        });
      }

      let wasBusy = false;
      watch(
        () => printing.job.value.kind,
        (kind) => {
          const busy = kind === "drawing" || kind === "sending";
          if (kind === "done") {
            // Tear the receipt off, then put the top of the story in view. Nothing scrolls again after this.
            printing.tearOff();
            // The cover leaves the page when the job ends, which moves the receipt up. Settle after the cut, once the press is back in its layout.
            settleAfterCut();
          }
          if (wasBusy && !busy) {
            cover.value = null;
            const next = afterJob(pending);
            pending = null;
            wasBusy = false;
            if (next !== null) startShelf(next.start);
          }
          wasBusy = busy;
        },
      );

      return () => {
        const p = printing;
        const visible = controlsVisible({
          receiptShown: p.receiptShown.value,
          canPrint: p.canPrint.value,
          job: p.job.value,
          slipExists: p.receiptShown.value,
          developer: false,
        });
        const empty = !p.receiptShown.value && offer.value === null && !failed.value;
        return h("div", { class: "machine" }, [
          h("main", { class: "paper-area", "data-testid": "paper-area" }, [
            cover.value === null || !isBusy() ? null : h(Cover, { story: cover.value }),
            offer.value === null ? null : h(OfferNotice, { offer: offer.value, onChoose }),
            failed.value ? h(FailureNotice, { text: SCREEN_TEXT }) : null,
            empty ? h("p", { class: "empty-hint" }, SCREEN_TEXT.emptyHint) : null,
            // The waiting scene: three shelf blocks stood on a plank under the press. Decoration only: the buttons are in the Dock.
            empty
              ? h(
                  "div",
                  { class: "shelf-scene", "aria-hidden": "true", "data-testid": "shelf-scene" },
                  SHELF_BUTTONS.map((b) => h("div", { class: `shelf-block shelf-block-${b.minutes}` }, [h("span", { class: "shelf-block-number" }, String(b.minutes)), h("span", { class: "shelf-block-unit" }, "minute")])),
                )
              : null,
            h("div", { "data-testid": "receipt" }, [
              h(ScreenPrinter, {
                text: KIT_TEXT,
                surfaceReady: false,
                plainText: p.plainText.value === "" || onReceipt.value === null ? p.plainText.value : `${readerTextOf(onReceipt.value)}\n${p.plainText.value}`,
                job: p.job.value,
                window: p.windowing.value,
                cut: p.cutting.value,
                paper: {
                  widthDots: p.profile.value.printer.printHeadWidth,
                  paperMm: p.profile.value.web.paperMm,
                  dotsPerMm: p.profile.value.printer.dotsPerMm,
                },
                onSurface: (element: unknown) => {
                  current = options.makeSurface?.(element);
                },
                onSkip: () => p.finishFeed(),
              }),
            ]),
            h(PrinterStatus, { job: p.job.value, text: KIT_TEXT }),
            h(ErrorNotice, { job: p.job.value, text: KIT_TEXT }),
            h(BrowserNote, { visible: visible.BrowserNote, text: KIT_TEXT }),
            h(PrinterConnect, {
              text: KIT_TEXT,
              visible: visible.PrinterConnect,
              afterCancel: p.afterCancel.value,
              onConnect: () => void p.connect(),
              onConnectAny: () => void p.connectAny(),
            }),
            h("details", { class: "printer-settings" }, [
              h("summary", SCREEN_TEXT.settingsTitle),
              h(PaperPicker, {
                text: KIT_TEXT,
                paperMm: p.profile.value.web.paperMm,
                printWidth: p.profile.value.printer.printHeadWidth as PrintWidth,
                // A change of paper takes effect at the next tap, which builds a new Receipt for it.
                onChange: (c: { paperMm: 58 | 80; printWidth: number }) => p.setPaper(c.paperMm, c.printWidth),
              }),
            ]),
          ]),
          h("footer", { class: "dock", "data-testid": "dock" }, [p.fallbackNote.value ? h("p", { class: "tt-browser-note", role: "status" }, SCREEN_TEXT.printerNotFound) : null, h(Dock, { darkTales: darkTales.value, text: SCREEN_TEXT, onShelf, onDark })]),
        ]);
      };
    },
  });
}
