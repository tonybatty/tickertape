import { ErrorNotice, PrintButton, PrinterRow, ScreenPrinter } from "@tickertape/web/vue";
import { controlsVisible } from "@tickertape/web";
import { showPrinter } from "@tickertape/web/dom";
import { defineComponent, h, ref, watch, type PropType } from "vue";
import type { JobState } from "@tickertape/web";
import type { PaperState } from "./usePaper.js";
import { KIT_TEXT, TEXT } from "./text.js";

// The Machine: a slot, the paper coming out of it, and the kit's Controls (Decision 8).
// The Story dispenser (apps/stories/src) has its own page and its own `machine` styles in style.css, so the two
// pages share class names, not code.

export const Machine = defineComponent({
  name: "Machine",
  props: {
    paper: { type: Object as PropType<PaperState>, required: true },
    onSurface: { type: Function as PropType<(element: unknown) => void>, required: true },
  },
  setup(props) {
    return () => {
      const p = props.paper;
      const printing = p.printing;
      const visible = controlsVisible({
        receiptShown: printing.receiptShown.value,
        canPrint: printing.canPrint.value,
        job: printing.job.value,
        slipExists: printing.receiptShown.value,
        developer: false,
      });
      return h("section", { class: "machine", "aria-label": TEXT.machineLabel }, [
        // One quiet row directly above the printer (print-controls spec, requirement 2).
        h(PrinterRow, { printing, text: KIT_TEXT, onPaper: () => void p.preview() }),
        h("div", { class: "machine-body" }, [
          h(
            "div",
            { class: "machine-paper", "data-testid": "screen-paper", "data-slip": p.slip.value },
            [
              h(ScreenPrinter, {
                text: KIT_TEXT,
                surfaceReady: printing.receiptShown.value,
                slipTorn: printing.slipTorn.value,
                // The broadsheet sets its headlines and labels as pictures, so the reader's copy takes the words from the builder.
                plainText: printing.plainText.value === "" ? "" : p.paper.value?.ok === true ? p.paper.value.text : printing.plainText.value,
                job: printing.job.value,
                feeding: printing.feeding.value,
                cut: printing.cutting.value,
                haunt: p.haunt.value,
                // A tap on a to-do stub tears it off alone, where the kit has tear cuts (Requirement 19.4).
                printer: p.caps.value.tearCut ? printing.stubs : null,
                paper: {
                  widthDots: printing.profile.value.printer.printHeadWidth,
                  paperMm: printing.profile.value.web.paperMm,
                  dotsPerMm: printing.profile.value.printer.dotsPerMm,
                },
                onSurface: props.onSurface,
                onTear: () => printing.tearOff(),
                onSkip: () => printing.finishFeed(),
              }),
              // Nothing has printed yet: the press waits, and the paper comes out when Print is pressed.
              printing.receiptShown.value ? null : h("p", { class: "machine-waiting", "data-testid": "machine-waiting" }, TEXT.waiting),
            ],
          ),
        ]),
        h(ErrorNotice, { job: printing.job.value, text: KIT_TEXT }),
      ]);
    };
  },
});

/**
 * Takes the visitor to the printer, once, as a print starts (downward-feed spec, Requirement 2.2). On a phone the printer sits below the
 * form. When it is already in view the page does not move. The page never follows the paper after this.
 */
export function showPaper(
  doc: Pick<Document, "querySelector"> = document,
  win: Pick<Window, "matchMedia" | "innerHeight"> = window,
): void {
  showPrinter(doc, win);
}

/** How long the button keeps saying "Printing" after the cut (paper-page-finish spec, Requirement 1.4). */
export const PRINT_HOLD_MS = 300;

/** The percent of the job sent, for the strip along the foot of the Print button. */
export function percentSent(job: JobState, holding: boolean): number {
  if (job.kind === "sending") return Math.round((job.accepted / job.total) * 100);
  return holding ? 100 : 0;
}

/**
 * The Print button in its bar. Fixed to the foot of the screen on a phone (machine.css). It keeps saying "Printing" through the cut
 * and for 300 ms after it, with its strip full.
 */
export const PrintBar = defineComponent({
  name: "PrintBar",
  props: { paper: { type: Object as PropType<PaperState>, required: true } },
  setup(props) {
    const hold = ref(false);
    let timer: ReturnType<typeof setTimeout> | undefined;
    watch(
      () => props.paper.printing.cutting.value,
      (now, was) => {
        if (now) hold.value = true;
        if (was && !now) {
          clearTimeout(timer);
          timer = setTimeout(() => (hold.value = false), PRINT_HOLD_MS);
        }
      },
    );
    return () => {
      const real = props.paper.printing.job.value;
      const holding = hold.value && (real.kind === "done" || real.kind === "idle");
      // While held, the button gets a sending job so it reads "Printing" and stays disabled.
      const shown: JobState = holding ? { kind: "sending", accepted: 1, total: 1 } : real;
      return h(
        "div",
        { class: "print-bar", "data-testid": "print-bar", style: { "--tt-sent": `${percentSent(real, holding)}%` } },
        [
          h("span", { "data-testid": "print-button", class: "print-button" }, [
            h(PrintButton, {
              job: shown,
              text: KIT_TEXT,
              onPrint: () => {
                showPaper();
                void props.paper.print();
              },
            }),
          ]),
        ],
      );
    };
  },
});
