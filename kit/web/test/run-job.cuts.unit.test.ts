import { CURRENT_VERSION, cutMarks, layout, type CutMark, type ReceiptDocument } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { createScreenPrinter, runJob, type JobState, type Transport } from "../src/index.js";
import { parseEscpos } from "../../core/test/raster/escpos-parse.js";
import { createFakeClock } from "./fake-clock.js";
import { createMemorySurface } from "./memory-surface.js";
import { webProfile } from "./screen-helpers.js";

const document = {
  version: CURRENT_VERSION,
  parts: [
    { name: "textLine", text: [{ text: "Milk", bold: false }] },
    { name: "cut", style: "partial" },
    { name: "textLine", text: [{ text: "Bread", bold: false }] },
  ],
} as unknown as ReceiptDocument;

describe("runJob and cut marks (Requirements 5.1, 2.6)", () => {
  test("reports the marks in onReady and sends one Mid_Cut on a profile that can cut partway", async () => {
    const base = webProfile({ width: 384 });
    const profile = { ...base, printer: { ...base.printer, partialCut: true } };
    const laid = layout(document, profile.printer);
    if (!laid.ok) throw new Error(laid.message);
    let cuts: readonly CutMark[] | undefined;
    const sent: Uint8Array[] = [];
    const printer = createScreenPrinter({ surface: createMemorySurface(), profile, clock: createFakeClock() });
    const recording: Transport = {
      id: printer.id,
      open: () => printer.open(),
      send: (chunk) => {
        sent.push(chunk);
        return printer.send(chunk);
      },
      close: () => printer.close(),
    };
    const state = await runJob({ document, profile, transport: recording, onState: () => {}, onReady: (ready) => void (cuts = ready.cuts) });
    expect(state.kind).toBe("done");
    expect(cuts).toEqual(cutMarks(laid.page));
    const bytes = Uint8Array.from(sent.flatMap((chunk) => Array.from(chunk)));
    const midCuts = parseEscpos(bytes).filter((command) => command.type === "cut" && command.mode === 0x42);
    expect(midCuts).toHaveLength(1);
  });

  test("fails as draw-failed before opening when the profile cannot cut partway", async () => {
    const profile = webProfile({ width: 384 });
    const laid = layout(document, profile.printer);
    expect(laid.ok).toBe(false);
    if (!laid.ok) expect(laid.field.endsWith(".style")).toBe(true);
    let opened = 0;
    let sends = 0;
    let ready = 0;
    const transport: Transport = {
      id: "screen",
      open: async () => {
        opened++;
        return { ok: true };
      },
      send: async () => {
        sends++;
        return { ok: true };
      },
      close: async () => {},
    };
    const states: JobState[] = [];
    const state = await runJob({ document, profile, transport, onState: (s) => void states.push(s), onReady: () => void ready++ });
    expect(state).toMatchObject({ kind: "failed", reason: "draw-failed" });
    expect(opened).toBe(0);
    expect(sends).toBe(0);
    expect(ready).toBe(0);
  });
});
