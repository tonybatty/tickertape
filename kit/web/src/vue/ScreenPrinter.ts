import type { CutMark } from "@tickertape/core";
import { defineComponent, h, ref, type PropType } from "vue";
import { paperCssWidth, paperGeometry } from "../geometry.js";
import { readerLines } from "../reader-text.js";
import { stubAtRow, tapRow } from "../stubs.js";
import type { JobState } from "../job.js";
import { PRESS_TEXT, STUB_TEXT, fillText, type PressText, type StubText } from "../text.js";
import { textProp } from "./shared.js";

// Hidden from the eye and kept for screen readers (Requirement 8).
const READER_ONLY =
  "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0";

/** What the Control needs to tear off one stub (stub-additions, Requirement 5.8). */
export interface StubPrinter {
  tearPoints(): readonly CutMark[];
  tearOffAt(index: number): boolean;
}

/** The facts `paperGeometry` needs to turn a tap into a dot row. */
export interface PaperFacts {
  widthDots: number;
  paperMm: number;
  dotsPerMm: number;
}

interface TapEvent {
  clientY?: number;
  offsetY?: number;
  currentTarget?: { clientWidth?: number; getBoundingClientRect?: () => { top: number } } | null;
}

/** The paper at real proportions (receipt-paper-size spec): its width, and the share of it the print area takes. */
function paperStyle(paper: PaperFacts): Record<string, string> {
  const { paperPx, printPx } = paperCssWidth(paper.paperMm, paper.widthDots, paper.dotsPerMm);
  return { "--tt-natural-w": `${paperPx}px`, "--tt-print-share": String(Math.min(1, printPx / paperPx)) };
}

export const ScreenPrinter = defineComponent({
  name: "ScreenPrinter",
  // surfaceReady: a Slip is on the paper, so the tear button shows.
  props: {
    surfaceReady: { type: Boolean, default: false },
    /** True once the whole slip is torn off: the buttons stop offering a tear. */
    slipTorn: { type: Boolean, default: false },
    plainText: { type: String, default: "" },
    text: textProp,
    /** The screen's stubs. Absent means no stub can be torn off alone. */
    printer: { type: Object as PropType<StubPrinter | null>, default: null },
    paper: { type: Object as PropType<PaperFacts | null>, default: null },
    stubText: { type: Object as PropType<StubText>, default: () => STUB_TEXT },
    /** The job the press shows on its lamp: PRINTING while it draws or sends, READY otherwise and when absent. */
    job: { type: Object as PropType<JobState | null>, default: null },
    /** The Daily Haunt: the room around the press goes dark and the press stays lit. */
    haunt: { type: Boolean, default: false },
    /** True while a job feeds on the screen and through the cut. The tear buttons wait until it ends. */
    feeding: { type: Boolean, default: false },
    /** The 900 ms the press stays in its feeding window after the last line. Nothing moves in it (printer-stop spec). */
    cut: { type: Boolean, default: false },
    pressText: { type: Object as PropType<PressText>, default: () => PRESS_TEXT },
  },
  // `surface` carries the element that holds the Tiles. The page gives it to the DOM entry.
  emits: ["surface", "tear", "skip", "tearStub"],
  setup(props, { emit }) {
    let given: unknown = null;
    const holder = (element: unknown): void => {
      if (element !== null && element !== given) emit("surface", element);
      given = element;
    };
    // The printer's stubs are not reactive. This counts torn stubs so the buttons are drawn again without the torn one.
    const stubsTorn = ref(0);
    const tearAt = (index: number): void => {
      if (props.printer?.tearOffAt(index) === true) {
        stubsTorn.value += 1;
        emit("tearStub", index);
      }
    };
    const onTap = (event: TapEvent): void => {
      // A tap on the paper finishes the feed, and on a stopped slip tears off the stub under it.
      emit("skip");
      const printer = props.printer ?? null;
      const paper = props.paper ?? null;
      if (printer === null || paper === null) return;
      const target = event.currentTarget ?? null;
      const top = target?.getBoundingClientRect?.().top;
      const offset = top !== undefined && event.clientY !== undefined ? event.clientY - top : (event.offsetY ?? 0);
      const ratio = typeof globalThis.devicePixelRatio === "number" && globalThis.devicePixelRatio > 0 ? globalThis.devicePixelRatio : 1;
      const { scale } = paperGeometry(paper.widthDots, paper.paperMm, paper.dotsPerMm, (target?.clientWidth ?? 0) * ratio);
      const index = stubAtRow(printer.tearPoints(), tapRow(offset, scale, ratio));
      if (index !== null) tearAt(index);
    };
    return () => {
      void stubsTorn.value;
      const points = props.slipTorn || props.feeding ? [] : (props.printer?.tearPoints() ?? []);
      const busy = props.job?.kind === "drawing" || props.job?.kind === "sending";
      const lamp = busy ? "printing" : "ready";
      const words = props.pressText ?? PRESS_TEXT;
      const secondary = "tt-button tt-button--secondary";
      const tears = [
        ...points.map((_point, index) =>
          h(
            "button",
            { type: "button", class: `${secondary} tt-tear-stub`, onClick: () => tearAt(index) },
            fillText((props.stubText ?? STUB_TEXT).tearStubButton, { n: index + 1, count: points.length }, props.text.notAvailable),
          ),
        ),
        ...(props.surfaceReady && !props.feeding
          ? [
              props.slipTorn
                ? h("button", { type: "button", class: secondary, disabled: true }, (props.stubText ?? STUB_TEXT).slipTornButton)
                : h("button", { type: "button", class: secondary, onClick: () => emit("tear") }, props.text.tearButton),
            ]
          : []),
      ];
      return h("div", { class: "tt-screen-printer tt-press", "data-haunt": props.haunt ? "on" : "off", "data-lamp": lamp, ...(props.paper ? { style: paperStyle(props.paper) } : {}), ...(props.feeding ? { "data-feeding": "on" } : {}), ...(props.cut ? { "data-cut": "on" } : {}) }, [
        // The body of the desk printer (desk-printer spec). Its parts are decoration; the lamp keeps its words for screen readers.
        h("div", { class: "tt-press-body" }, [
          h("span", { class: "tt-press-lid", "aria-hidden": "true" }),
          h("span", { class: "tt-press-plate", "aria-hidden": "true" }, words.plate),
          h("span", { class: "tt-press-lamp", "data-lamp": lamp }, busy ? words.lampPrinting : words.lampReady),
          h("span", { class: "tt-press-key", "aria-hidden": "true" }, [h("span", { class: "tt-press-key-label" }, words.feedKey)]),
          h("span", { class: "tt-press-band", "aria-hidden": "true" }, [h("span", { class: "tt-press-screw" }), h("span", { class: "tt-press-screw" })]),
          h("span", { class: "tt-press-slot", "aria-hidden": "true" }),
          h("span", { class: "tt-press-lip", "aria-hidden": "true" }),
        ]),
        h("div", { class: "tt-paper", "aria-hidden": "true", ref: holder, onClick: onTap }),
        h(
          "div",
          { class: "tt-reader-text", role: "region", "aria-label": props.text.slipLabel, style: READER_ONLY },
          readerLines(props.plainText, props.text).map((line) => h("p", line)),
        ),
        // One centred row of tear buttons under the paper, all in the shared secondary style (printer-finish spec, Requirement 7).
        ...(tears.length > 0 ? [h("div", { class: "tt-press-tears" }, tears)] : []),
      ]);
    };
  },
});
