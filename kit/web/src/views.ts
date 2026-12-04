import type { JobState } from "./job.js";
import { fillText, type ErrorTextMap, type ScreenText } from "./text.js";
import type { FailureReason } from "./transport.js";

// The views (browser-printing, Requirement 16). Plain functions that decide what each Control
// shows. A Control only forwards props and events, so every decision is tested here without a DOM.

export type ControlName =
  | "ScreenPrinter"
  | "PrintButton"
  | "PrinterConnect"
  | "PrinterStatus"
  | "BrowserNote"
  | "ErrorNotice"
  | "SavePng"
  | "SaveBytes"
  | "PaperPicker"
  | "DevRuler";

/** The priority order. The last is cut first. The first six are the safe minimum. */
export const CONTROL_ORDER: readonly ControlName[] = [
  "ScreenPrinter",
  "PrintButton",
  "PrinterConnect",
  "PrinterStatus",
  "BrowserNote",
  "ErrorNotice",
  "SavePng",
  "SaveBytes",
  "PaperPicker",
  "DevRuler",
];

export function controlsVisible(s: {
  receiptShown: boolean;
  canPrint: boolean;
  job: JobState;
  slipExists: boolean;
  developer: boolean;
}): Record<ControlName, boolean> {
  return {
    ScreenPrinter: true,
    PrintButton: true,
    // From the first paint, so a visitor with a printer need not print once to find it (printer-settings spec, Requirement 1.1).
    PrinterConnect: s.canPrint,
    PrinterStatus: true,
    BrowserNote: !s.canPrint,
    ErrorNotice: s.job.kind === "failed",
    SavePng: s.slipExists,
    SaveBytes: s.slipExists,
    PaperPicker: true,
    // Only an explicit true shows the ruler, so a missing option never does.
    DevRuler: s.developer === true,
  };
}

export type StatusKind = "idle" | "printing" | "done" | "failed" | "no-printer";

export function statusView(job: JobState, text: ScreenText): { kind: StatusKind; line: string } {
  switch (job.kind) {
    case "idle":
      return { kind: "idle", line: text.statusIdle };
    case "drawing":
      return { kind: "printing", line: text.statusDrawing };
    case "sending": {
      const percent = job.total > 0 ? Math.floor((job.accepted / job.total) * 100) : 0;
      return { kind: "printing", line: fillText(text.statusPrinting, { percent }, text.notAvailable) };
    }
    case "done":
      return { kind: "done", line: text.statusDone };
    case "failed":
      return { kind: "failed", line: text.statusFailed };
    case "no-printer-chosen":
      // Not a failure: the status never takes the failed kind for a cancelled chooser.
      return { kind: "no-printer", line: text.statusNoPrinter };
  }
}

export function errorView(reason: FailureReason, text: ErrorTextMap): { title: string; steps: string[] } {
  const entry = text[reason];
  return { title: entry.title, steps: [...entry.steps] };
}

export function connectView(s: { afterCancel: boolean }, text: ScreenText): { primary: string; showAny: boolean; hint: string } {
  return {
    primary: text.connectButton,
    showAny: s.afterCancel,
    hint: s.afterCancel ? text.connectAfterCancel : text.connectHint,
  };
}

/** The ruler lines, or the `notAvailable` line when there is no reading. */
export function rulerView(r: { lengthCm: number; inkMetres: number } | null, text: ScreenText): string[] {
  if (r === null) return [text.notAvailable];
  const fixed = (n: number, digits: number): string | undefined => (Number.isFinite(n) ? n.toFixed(digits) : undefined);
  return [
    fillText(text.rulerLength, { cm: fixed(r.lengthCm, 1) }, text.notAvailable),
    fillText(text.rulerInk, { metres: fixed(r.inkMetres, 2) }, text.notAvailable),
  ];
}
