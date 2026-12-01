import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import {
  MUNBYN_ITPP047,
  STUB_TEXT,
  controlsVisible,
  type Clock,
  type ControlName,
  type Downloader,
  type JobState,
  type StorageLike,
  type Surface,
  type WebDeviceProfile,
} from "@tickertape/web";
import { browserReducedMotion } from "@tickertape/web/dom";
import { usePrinting, type Printing } from "@tickertape/web/vue";
import { shallowRef } from "vue";
import { expandTodo } from "../../core/scripts/todo-document.js";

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
  /** The to-do stubs of stub-additions, printed on the same screen. */
  todo: Printing;
  /** The Printing whose slip is on the screen now. */
  active(): Printing;
  print(): Promise<JobState>;
  printTodo(): Promise<JobState>;
  controlsVisible(): Record<ControlName, boolean>;
}

/** The to-do document of kit/core, expanded for the paper in use, so a stub keeps its size on any paper. */
function todoFor(profile: WebDeviceProfile): ReceiptDocument {
  const expanded = expandTodo(profile.printer);
  // The to-do document is fixed and valid, so this fails only on a bad profile; the sample prints instead.
  return expanded.ok ? expanded.document : sampleDocument;
}

export function startDemo(deps: DemoDeps): Demo {
  const options = {
    profile: MUNBYN_ITPP047,
    appName: "tickertape-demo",
    env: deps.env,
    surface: () => deps.surface,
    clock: deps.clock,
    ...(deps.storage !== undefined ? { storage: deps.storage } : {}),
    ...(deps.downloader !== undefined ? { downloader: deps.downloader } : {}),
    reducedMotion: browserReducedMotion,
  };
  const printing = usePrinting({ ...options, document: sampleDocument });
  const todo = usePrinting({ ...options, document: todoFor });
  const active = shallowRef<Printing>(printing);
  return {
    printing,
    todo,
    active: () => active.value,
    print: () => {
      active.value = printing;
      return printing.print();
    },
    printTodo: () => {
      active.value = todo;
      return todo.print();
    },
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

/** The parts of `document` the to-do button needs. A test passes a recording one. */
export interface ButtonDocument {
  createElement(tag: "button"): {
    type: string;
    textContent: string | null;
    addEventListener(event: "click", listener: () => void): void;
  };
  body: { appendChild(child: never): unknown };
}

/** Adds the second button of the demo, which feeds the to-do stubs out on the screen printer (stub-additions, Requirement 7.4). */
export function addTodoButton(doc: ButtonDocument, onPrint: () => void): void {
  const button = doc.createElement("button");
  button.type = "button";
  button.textContent = STUB_TEXT.printTodoButton;
  button.addEventListener("click", onPrint);
  doc.body.appendChild(button as never);
}
