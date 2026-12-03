import type { PrintWidth } from "@tickertape/web";
import { ErrorNotice, PaperPicker, PrintButton, PrinterConnect, PrinterStatus, ScreenPrinter } from "@tickertape/web/vue";
import { controlsVisible } from "@tickertape/web";
import { defineComponent, h, type PropType } from "vue";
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
                window: printing.windowing.value,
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
        h("div", { class: "machine-controls" }, [
          h(PrinterStatus, { job: printing.job.value, text: KIT_TEXT }),
          h(ErrorNotice, { job: printing.job.value, text: KIT_TEXT }),
          h(PrinterConnect, {
            text: KIT_TEXT,
            visible: visible.PrinterConnect,
            afterCancel: printing.afterCancel.value,
            onConnect: () => void printing.connect(),
            onConnectAny: () => void printing.connectAny(),
          }),
          h(PaperPicker, {
            text: KIT_TEXT,
            paperMm: printing.profile.value.web.paperMm,
            printWidth: printing.profile.value.printer.printHeadWidth as PrintWidth,
            onChange: (c: { paperMm: 58 | 80; printWidth: number }) => {
              printing.setPaper(c.paperMm, c.printWidth);
              void p.preview();
            },
          }),
        ]),
      ]);
    };
  },
});

/**
 * Takes the visitor to the paper. On a phone the paper sits below the form, so a press of Print would seem to
 * do nothing. When the top of the paper is already in the upper half of the screen (a laptop), the page does not move.
 * Reduced motion jumps instead of gliding.
 */
export function showPaper(
  doc: Pick<Document, "querySelector"> = document,
  win: Pick<Window, "matchMedia" | "innerHeight"> = window,
): void {
  const paper = doc.querySelector('[data-testid="screen-paper"]');
  if (paper === null) return;
  const { top, bottom } = paper.getBoundingClientRect();
  if (top >= 0 && top < win.innerHeight / 2 && bottom > 0) return;
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  paper.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
}

/** The Print button in its bar. Fixed to the foot of the screen on a phone (machine.css). */
export const PrintBar = defineComponent({
  name: "PrintBar",
  props: { paper: { type: Object as PropType<PaperState>, required: true } },
  setup(props) {
    return () =>
      h("div", { class: "print-bar", "data-testid": "print-bar" }, [
        h("span", { "data-testid": "print-button", class: "print-button" }, [
          h(PrintButton, {
            job: props.paper.printing.job.value,
            text: KIT_TEXT,
            onPrint: () => {
              showPaper();
              void props.paper.print();
            },
          }),
        ]),
      ]);
  },
});
