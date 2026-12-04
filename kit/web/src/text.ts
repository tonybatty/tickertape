import type { FailureReason } from "./transport.js";

// Screen text as data (browser-printing, Requirement 15). Every string a Control shows is here and
// nowhere else. The words follow .kiro/steering/writing-style.md. A `{name}` is a slot that
// fillText replaces.

export const SCREEN_TEXT = {
  printButton: "Print receipt",
  printButtonBusy: "Printing",
  connectButton: "Connect a printer",
  connectAnyButton: "Show all USB devices",
  connectHint: "Printed on screen. Connect a printer to print it on paper.",
  connectedWord: "Connected",
  printerLine: "Printer: {paper} mm paper, {dots} dots",
  changeButton: "Change",
  recognisedLine: "Recognised: {name}, {paper} mm",
  askPaper: "Which paper is in your printer?",
  widthTestButton: "2 cm width test",
  widthTestHint: "Prints a short strip that marks both edges.",
  connectAfterCancel: "No printer was chosen. If yours is not in the list, show all USB devices.",
  savePngButton: "Save as PNG",
  saveBytesButton: "Save print file",
  tearButton: "Tear off slip",
  statusIdle: "Ready to print.",
  statusDrawing: "Getting your receipt ready.",
  statusPrinting: "Printing, {percent}% sent.",
  statusDone: "Done. Your receipt has printed.",
  statusFailed: "The receipt did not finish printing.",
  statusNoPrinter: "No printer chosen. Your receipt is on the screen.",
  browserNote:
    "Printing to a printer works in Chrome and Edge, on a computer or an Android phone. You can still see and save your receipt here.",
  paperLabel: "Paper size",
  paper58: "58 mm paper",
  paper80: "80 mm paper",
  widthLabel: "Print width",
  width384: "384 dots",
  width512: "512 dots",
  width576: "576 dots",
  widthHint: "The printer's test page shows the right width.",
  receiptNoText: "This receipt has no text.",
  slipLabel: "Your receipt",
  rulerLength: "Length: {cm} cm",
  rulerInk: "Ink: {metres} m",
  notAvailable: "Not available",
};

export type ScreenText = { [K in keyof typeof SCREEN_TEXT]: string };

/**
 * Screen text of stub-additions (Requirement 5.8). It sits apart from SCREEN_TEXT, whose strings are
 * the table of the browser-printing design, so that table and its test stay as they are.
 */
export const STUB_TEXT = {
  tearStubButton: "Tear off stub {n} of {count}",
  printTodoButton: "Print to-do stubs",
  slipTornButton: "Slip torn off",
};

export type StubText = { [K in keyof typeof STUB_TEXT]: string };

/** The press lamp (press-on-screen, Requirement 1.3). Apart from SCREEN_TEXT, whose table and test stay as they are. */
export const PRESS_TEXT = {
  lampPrinting: "PRINTING",
  lampReady: "READY",
  plate: "Tickertape",
  feedKey: "Feed",
};

export type PressText = { [K in keyof typeof PRESS_TEXT]: string };

export interface ErrorText {
  title: string;
  /** Full sentences. The Controls number them. */
  steps: readonly string[];
}
export type ErrorTextMap = Record<FailureReason, ErrorText>;

// Error text avoids contractions so the sentences stay short and plain.
export const ERROR_TEXT: ErrorTextMap = {
  "in-use": {
    title: "Something else on this computer is using the printer.",
    steps: [
      "Close any other program or browser tab that prints to this printer.",
      "Unplug the printer, wait a few seconds and plug it in again.",
      "Choose Connect a printer, then Print receipt.",
      "If it still fails, choose Save print file and ask the person who looks after the printer.",
    ],
  },
  unplugged: {
    title: "The printer was unplugged before the receipt finished.",
    steps: [
      "Plug the printer back in and check that it is switched on.",
      "Tear off the part that did print.",
      "Choose Connect a printer, then Print receipt to start again from the top.",
    ],
  },
  "write-failed": {
    title: "The printer stopped taking the receipt.",
    steps: [
      "Check that the printer has paper and that its lid is shut.",
      "Switch the printer off and on again.",
      "Choose Print receipt to try again.",
      "If it still fails, choose Save print file.",
    ],
  },
  "wrong-device": {
    title: "That device cannot print receipts.",
    steps: [
      "Choose Connect a printer again.",
      "Pick the receipt printer from the list.",
      "If it is not in the list, choose Show all USB devices.",
    ],
  },
  "draw-failed": {
    title: "The receipt could not be drawn.",
    steps: ["Choose Print receipt to try again.", "If it fails again, reload the page and try once more."],
  },
};

/** The defaults with each given key replaced. A key that does not exist, or a value that is not text, is ignored. */
export function mergeText(overrides: Partial<ScreenText> | Record<string, unknown>): ScreenText {
  const merged: ScreenText = { ...SCREEN_TEXT };
  for (const key of Object.keys(SCREEN_TEXT) as (keyof ScreenText)[]) {
    const value = Object.prototype.hasOwnProperty.call(overrides, key) ? (overrides as Record<string, unknown>)[key] : undefined;
    if (typeof value === "string") merged[key] = value;
  }
  return merged;
}

/**
 * Replaces each `{name}` with its value. A value that is missing (absent, null, undefined, or a
 * number that is not finite) becomes `notAvailable`, so no `{name}`, `null` or `undefined` is left.
 */
export function fillText(
  template: string,
  values: Record<string, string | number | null | undefined>,
  notAvailable: string = SCREEN_TEXT.notAvailable,
): string {
  return template.replace(/\{([A-Za-z]+)\}/g, (_slot, name: string) => {
    const value = Object.prototype.hasOwnProperty.call(values, name) ? values[name] : undefined;
    if (typeof value === "string") return value;
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return notAvailable;
  });
}
