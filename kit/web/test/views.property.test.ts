import fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  CONTROL_ORDER,
  ERROR_TEXT,
  FAILURE_REASONS,
  SCREEN_TEXT,
  controlsVisible,
  errorView,
  statusView,
  type JobState,
} from "../src/index.js";

// Feature: browser-printing, Property 17: Developers see the ruler and visitors do not
// Validates: Requirement 10.4
// Feature: browser-printing, Property 24: Only a browser that can print is offered a printer
// Validates: Requirements 14.2, 14.3
// Feature: browser-printing, Property 26: The Controls show what they should and nothing else
// Validates: Requirements 16.1, 16.4, 16.5, 16.8, 14.2
// Feature: browser-printing, Property 19: A cancelled chooser is never a failure
// The status line half: statusView of no-printer-chosen is the statusNoPrinter line.

const arbReason = fc.constantFrom(...FAILURE_REASONS);
const arbJob: fc.Arbitrary<JobState> = fc.oneof(
  fc.constant<JobState>({ kind: "idle" }),
  fc.constant<JobState>({ kind: "drawing" }),
  fc.record({ kind: fc.constant("sending" as const), accepted: fc.nat(50), total: fc.integer({ min: 1, max: 50 }) }),
  fc.constant<JobState>({ kind: "done" }),
  arbReason.map((reason): JobState => ({ kind: "failed", reason })),
  fc.constant<JobState>({ kind: "no-printer-chosen" }),
);
const arbInput = fc.record({
  receiptShown: fc.boolean(),
  canPrint: fc.boolean(),
  job: arbJob,
  slipExists: fc.boolean(),
  developer: fc.boolean(),
});

describe("Property 17: Developers see the ruler and visitors do not", () => {
  test("DevRuler is visible if and only if developer is true", () => {
    fc.assert(
      fc.property(arbInput, (input) => {
        expect(controlsVisible(input).DevRuler).toBe(input.developer);
      }),
      { numRuns: 200 },
    );
  });

  test("an input with developer left out shows no ruler", () => {
    const { developer: _developer, ...rest } = { receiptShown: true, canPrint: true, job: { kind: "idle" } as JobState, slipExists: true, developer: true };
    expect(controlsVisible(rest as never).DevRuler).toBe(false);
  });
});

describe("Property 24: Only a browser that can print is offered a printer", () => {
  test("BrowserNote shows if and only if canPrint is false, and ErrorNotice never shows for it", () => {
    fc.assert(
      fc.property(arbInput, (input) => {
        const visible = controlsVisible(input);
        expect(visible.BrowserNote).toBe(!input.canPrint);
        if (!input.canPrint) expect(visible.PrinterConnect).toBe(false);
        if (input.job.kind !== "failed") expect(visible.ErrorNotice).toBe(false);
      }),
      { numRuns: 200 },
    );
  });
});

describe("Property 26: The Controls show what they should and nothing else", () => {
  test("PrinterConnect only with a receipt shown and canPrint, ErrorNotice only for failed, saves only with a Slip", () => {
    fc.assert(
      fc.property(arbInput, (input) => {
        const visible = controlsVisible(input);
        expect(visible.PrinterConnect).toBe(input.receiptShown && input.canPrint);
        expect(visible.ErrorNotice).toBe(input.job.kind === "failed");
        expect(visible.SavePng).toBe(input.slipExists);
        expect(visible.SaveBytes).toBe(input.slipExists);
        for (const always of ["ScreenPrinter", "PrintButton", "PrinterStatus", "PaperPicker"] as const) {
          expect(visible[always]).toBe(true);
        }
      }),
      { numRuns: 200 },
    );
  });

  test("CONTROL_ORDER has the ten names in the priority order", () => {
    expect([...CONTROL_ORDER]).toEqual([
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
    ]);
  });

  test("errorView gives the title and steps of the table for each reason, and nothing else", () => {
    for (const reason of FAILURE_REASONS) {
      const view = errorView(reason, ERROR_TEXT);
      expect(view).toEqual({ title: ERROR_TEXT[reason].title, steps: [...ERROR_TEXT[reason].steps] });
      expect(Object.keys(view).sort()).toEqual(["steps", "title"]);
    }
  });

  test("statusView gives a line from the text table for every state", () => {
    const lines = new Set(Object.values(SCREEN_TEXT));
    fc.assert(
      fc.property(arbJob, (job) => {
        const view = statusView(job, SCREEN_TEXT);
        const known = [...lines].some((line) => (line.includes("{percent}") ? view.line.startsWith("Printing, ") : line === view.line));
        expect(known).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  test("Property 19: A cancelled chooser is never a failure, statusView of no-printer-chosen is the statusNoPrinter line and is not failed", () => {
    const view = statusView({ kind: "no-printer-chosen" }, SCREEN_TEXT);
    expect(view.line).toBe(SCREEN_TEXT.statusNoPrinter);
    expect(view.kind).toBe("no-printer");
  });

  test("statusView counts the percent from the chunks accepted", () => {
    expect(statusView({ kind: "sending", accepted: 2, total: 5 }, SCREEN_TEXT).line).toBe("Printing, 40% sent.");
    expect(statusView({ kind: "idle" }, SCREEN_TEXT)).toEqual({ kind: "idle", line: SCREEN_TEXT.statusIdle });
    expect(statusView({ kind: "failed", reason: "in-use" }, SCREEN_TEXT).kind).toBe("failed");
  });
});
