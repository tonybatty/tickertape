import { renderToString } from "@vue/server-renderer";
import fc from "fast-check";
import { createSSRApp, type Component } from "vue";
import { describe, expect, test } from "vitest";
import { FAILURE_REASONS, SCREEN_TEXT, mergeText, type JobState } from "../src/index.js";
import {
  BrowserNote,
  DevRuler,
  ErrorNotice,
  PaperPicker,
  PrintButton,
  PrinterConnect,
  PrinterStatus,
  SaveBytes,
  SavePng,
  ScreenPrinter,
} from "../src/vue/index.js";

// Feature: browser-printing, Property 27: Rendered Controls never show null or undefined
// Validates: Requirements 16.6, 16.7, 16.9, 16.11, 16.13, 8.1, 8.2, 8.3
// Feature: browser-printing, Property 32: The text copy is there before the paper moves and does not change
// The Control half: ScreenPrinter renders every line of plainText.

const html = (component: Component, props: Record<string, unknown>): Promise<string> =>
  renderToString(createSSRApp(component, props));

const text = mergeText({});
const jobs: JobState[] = [
  { kind: "idle" },
  { kind: "drawing" },
  { kind: "sending", accepted: 0, total: 3 },
  { kind: "sending", accepted: 2, total: 3 },
  { kind: "done" },
  { kind: "no-printer-chosen" },
  ...FAILURE_REASONS.map((reason): JobState => ({ kind: "failed", reason })),
];
const reading = { lengthCm: 12.3, inkMetres: 4.56 };

const states: { name: string; component: Component; props: Record<string, unknown> }[] = [];
for (const job of jobs) {
  states.push({ name: `PrintButton ${job.kind}`, component: PrintButton, props: { job, text } });
  states.push({ name: `PrinterStatus ${job.kind}`, component: PrinterStatus, props: { job, text } });
  states.push({ name: `ErrorNotice ${job.kind}`, component: ErrorNotice, props: { job, text } });
}
for (const visible of [true, false]) {
  for (const afterCancel of [true, false]) states.push({ name: `PrinterConnect ${visible} ${afterCancel}`, component: PrinterConnect, props: { visible, afterCancel, text } });
  states.push({ name: `BrowserNote ${visible}`, component: BrowserNote, props: { visible, text } });
  states.push({ name: `SaveBytes ${visible}`, component: SaveBytes, props: { visible, text } });
  for (const stopped of [true, false]) states.push({ name: `SavePng ${visible} ${stopped}`, component: SavePng, props: { visible, stopped, text } });
}
for (const developer of [true, false]) {
  for (const r of [reading, null]) states.push({ name: `DevRuler ${developer} ${r === null ? "none" : "reading"}`, component: DevRuler, props: { developer, reading: r, text } });
}
for (const paperMm of [58, 80]) {
  for (const printWidth of [384, 512, 576]) states.push({ name: `PaperPicker ${paperMm} ${printWidth}`, component: PaperPicker, props: { paperMm, printWidth, text } });
}
for (const surfaceReady of [true, false]) {
  states.push({ name: `ScreenPrinter ${surfaceReady}`, component: ScreenPrinter, props: { surfaceReady, plainText: "One\nTwo", text } });
  states.push({ name: `ScreenPrinter ${surfaceReady} empty`, component: ScreenPrinter, props: { surfaceReady, plainText: "", text } });
}

describe("Property 27: Rendered Controls never show null or undefined", () => {
  test.each(states)("$name has no null, undefined, NaN or empty button", async ({ component, props }) => {
    const out = await html(component, props);
    expect(out).not.toMatch(/null|undefined|NaN/);
    expect(out).not.toMatch(/<button[^>]*>\s*<\/button>/);
  });

  test("PrintButton is disabled for drawing and sending only", async () => {
    for (const job of jobs) {
      const out = await html(PrintButton, { job, text });
      const disabled = /<button[^>]* disabled/.test(out);
      expect(disabled, job.kind).toBe(job.kind === "drawing" || job.kind === "sending");
      expect(out).toContain(job.kind === "drawing" || job.kind === "sending" ? SCREEN_TEXT.printButtonBusy : SCREEN_TEXT.printButton);
    }
  });

  test("DevRuler renders nothing unless developer is true", async () => {
    expect(await html(DevRuler, { developer: false, reading, text })).not.toMatch(/Length|Ink/);
    const on = await html(DevRuler, { developer: true, reading, text });
    expect(on).toContain("Length: 12.3 cm");
    expect(on).toContain("Ink: 4.56 m");
    expect(await html(DevRuler, { developer: true, reading: null, text })).toContain(SCREEN_TEXT.notAvailable);
  });

  test("PrinterConnect and the other visible-gated Controls render nothing when not visible", async () => {
    expect(await html(PrinterConnect, { visible: false, afterCancel: false, text })).not.toContain("button");
    expect(await html(BrowserNote, { visible: false, text })).not.toContain(SCREEN_TEXT.browserNote);
    expect(await html(SaveBytes, { visible: false, text })).not.toContain("button");
    expect(await html(SavePng, { visible: false, stopped: true, text })).not.toContain("button");
    expect(await html(ErrorNotice, { job: { kind: "done" }, text })).not.toContain("<li");
  });

  test("PrinterConnect shows the any-device button only after a cancel", async () => {
    expect(await html(PrinterConnect, { visible: true, afterCancel: false, text })).not.toContain(SCREEN_TEXT.connectAnyButton);
    const after = await html(PrinterConnect, { visible: true, afterCancel: true, text });
    expect(after).toContain(SCREEN_TEXT.connectAnyButton);
    expect(after).toContain(SCREEN_TEXT.connectAfterCancel);
  });

  test("SavePng offers a download only when the paper has stopped", async () => {
    expect(await html(SavePng, { visible: true, stopped: false, text })).toMatch(/<button[^>]* disabled/);
    expect(await html(SavePng, { visible: true, stopped: true, text })).not.toMatch(/<button[^>]* disabled/);
  });

  test("ErrorNotice shows the title and numbered steps for a failed job and nothing else", async () => {
    const out = await html(ErrorNotice, { job: { kind: "failed", reason: "in-use" }, text });
    expect(out).toContain("Something else on this computer is using the printer.");
    expect(out.match(/<li/g)?.length).toBe(4);
    expect(out).toContain("<ol");
  });

  test("PrinterStatus shows a line from the text table", async () => {
    expect(await html(PrinterStatus, { job: { kind: "done" }, text })).toContain(SCREEN_TEXT.statusDone);
    expect(await html(PrinterStatus, { job: { kind: "no-printer-chosen" }, text })).toContain(SCREEN_TEXT.statusNoPrinter);
    expect(await html(PrinterStatus, { job: { kind: "sending", accepted: 1, total: 4 }, text })).toContain("Printing, 25% sent.");
  });

  test("the Controls take their words from a merged text prop", async () => {
    const custom = mergeText({ printButton: "Make it", statusIdle: "Waiting.", connectButton: "Pick one", saveBytesButton: "Raw file" });
    expect(await html(PrintButton, { job: { kind: "idle" }, text: custom })).toContain("Make it");
    expect(await html(PrinterStatus, { job: { kind: "idle" }, text: custom })).toContain("Waiting.");
    expect(await html(PrinterConnect, { visible: true, afterCancel: false, text: custom })).toContain("Pick one");
    expect(await html(SaveBytes, { visible: true, text: custom })).toContain("Raw file");
  });

  test("PaperPicker offers both papers and all three widths, with the current ones chosen", async () => {
    const out = await html(PaperPicker, { paperMm: 58, printWidth: 512, text });
    for (const label of [text.paper58, text.paper80, text.width384, text.width512, text.width576, text.paperLabel, text.widthLabel, text.widthHint]) {
      expect(out).toContain(label.replace(/'/g, "&#39;"));
    }
    expect(out).toMatch(/<option value="58" selected/);
    expect(out).toMatch(/<option value="512" selected/);
  });
});

describe("Property 27 and 32: ScreenPrinter", () => {
  test("it marks the canvas area aria-hidden and holds every line of plainText", async () => {
    await fc.assert(
      // A random line can itself spell "null" or "NaN" (seed 723918592 gave "nullA"), which the
      // last check would then find in the line, not in the Control. Lines never hold those words.
      fc.asyncProperty(fc.array(fc.stringMatching(/^[A-Za-z0-9]{1,12}$/).filter((s) => !/null|undefined|NaN/.test(s)), { minLength: 1, maxLength: 10 }), fc.boolean(), async (lines, surfaceReady) => {
        const out = await html(ScreenPrinter, { surfaceReady, plainText: lines.join("\n"), text });
        expect(out).toMatch(/aria-hidden="true"/);
        for (const line of lines) expect(out).toContain(line);
        expect(out).not.toMatch(/null|undefined|NaN/);
      }),
      { numRuns: 100 },
    );
  });

  test("an empty text gives the receiptNoText line", async () => {
    expect(await html(ScreenPrinter, { surfaceReady: false, plainText: "", text })).toContain(SCREEN_TEXT.receiptNoText);
  });

  test("Property 32: the text copy is the same whatever state the feed is in", async () => {
    // The Control takes no feed state at all, so its text copy cannot change with it.
    const lines = "Milk\nBread\nEggs";
    const a = await html(ScreenPrinter, { surfaceReady: false, plainText: lines, text });
    const b = await html(ScreenPrinter, { surfaceReady: true, plainText: lines, text });
    for (const line of ["Milk", "Bread", "Eggs"]) {
      expect(a).toContain(line);
      expect(b).toContain(line);
    }
  });
});
