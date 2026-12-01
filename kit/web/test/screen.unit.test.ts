import {
  PROFILE_58MM,
  PROFILE_80MM,
  createBitmap,
  diffBitmaps,
  escposDriver,
  layout,
  render,
  roundTrip,
  setDot,
} from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { sampleDocument } from "../../core/scripts/sample-document.js";
import { createScreenPrinter, runJob, splitChunks, toEscposProfile, type JobState } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createMemorySurface } from "./memory-surface.js";
import { printDocument, webProfile } from "./screen-helpers.js";

describe("Screen_Printer examples", () => {
  test("open clears the Surface and the count", async () => {
    const surface = createMemorySurface();
    const printer = createScreenPrinter({ surface, profile: webProfile(), clock: createFakeClock() });
    const document = sampleDocument;
    await runJob({ document, profile: webProfile(), transport: printer, onState: () => {} });
    expect(printer.consumedBytes()).toBeGreaterThan(0);
    expect(printer.shownRows()).toBeGreaterThan(0);
    const clears = surface.calls.filter((call) => call === "clear").length;
    expect((await printer.open()).ok).toBe(true);
    expect(surface.calls.filter((call) => call === "clear").length).toBe(clears + 1);
    expect(printer.consumedBytes()).toBe(0);
    expect(printer.shownRows()).toBe(0);
    expect(surface.totalVisibleRows()).toBe(0);
    expect(surface.begins.at(-1)).toEqual({ widthDots: 576, marginLeftDots: 32, marginRightDots: 32 });
  });

  for (const [label, width, base] of [
    ["58 mm", 384, PROFILE_58MM],
    ["80 mm", 576, PROFILE_80MM],
  ] as const) {
    test(`the sample receipt at ${label} is drawn, equals render() and round-trips`, async () => {
      const profile = webProfile({ width });
      const printed = await printDocument({ document: sampleDocument, profile, clock: createFakeClock() });
      expect(printed.state.kind).toBe("done");
      const laid = layout(sampleDocument, { ...base.printer });
      if (!laid.ok) throw new Error(laid.message);
      const drawn = render(laid.page, profile.printer);
      if (!drawn.ok) throw new Error(drawn.error.message);
      expect(diffBitmaps(printed.surface.joined(), drawn.bitmap).equal).toBe(true);
      const device = toEscposProfile(profile);
      if (!device.ok) throw new Error(device.error.message);
      expect(roundTrip(escposDriver, { receipts: [drawn.bitmap] }, device.profile)).toEqual({ ok: true });
    });
  }

  test("a 5,000 row Bitmap is drawn in three Tiles of at most 2,000 rows", async () => {
    const profile = webProfile({ width: 576 });
    const bitmap = createBitmap(576, 5000);
    for (let y = 0; y < 5000; y += 3) setDot(bitmap, (y * 7) % 576, y, true);
    const device = toEscposProfile(profile);
    if (!device.ok) throw new Error(device.error.message);
    const encoded = escposDriver.encode({ receipts: [bitmap] }, device.profile);
    if (!encoded.ok) throw new Error(encoded.error.message);
    const chunks = splitChunks(encoded.outputs[0]!, profile.web.chunkBytes);
    if (!chunks.ok) throw new Error(chunks.error.message);

    const surface = createMemorySurface();
    const printer = createScreenPrinter({ surface, profile, clock: createFakeClock() });
    expect((await printer.open()).ok).toBe(true);
    for (const chunk of chunks.chunks) expect((await printer.send(chunk)).ok).toBe(true);
    expect(surface.tileHeights()).toEqual([2000, 2000, 1000]);
    expect(diffBitmaps(surface.joined(), bitmap).equal).toBe(true);
  });

  test("runJob with the Screen_Printer and no printer ends in done, and pressing twice makes two Slips", async () => {
    const profile = webProfile();
    const surface = createMemorySurface();
    const printer = createScreenPrinter({ surface, profile, clock: createFakeClock() });
    const states: JobState[] = [];
    const run = () => runJob({ document: sampleDocument, profile, transport: printer, onState: (s) => void states.push(s) });

    expect((await run()).kind).toBe("done");
    const first = surface.joined();
    expect((await run()).kind).toBe("done");
    expect(surface.calls.filter((call) => call === "clear")).toHaveLength(2);
    expect(surface.calls.filter((call) => call === "begin")).toHaveLength(2);
    expect(states.filter((s) => s.kind === "done")).toHaveLength(2);
    expect(surface.joined()).toEqual(first);
  });

  test("the same document and profile give the same bytes and the same Tiles on two runs", async () => {
    const profile = webProfile({ width: 384 });
    const a = await printDocument({ document: sampleDocument, profile, clock: createFakeClock() });
    const b = await printDocument({ document: sampleDocument, profile, clock: createFakeClock() });
    expect(a.bytes).toEqual(b.bytes);
    expect(a.surface.joined()).toEqual(b.surface.joined());
    expect(a.surface.calls).toEqual(b.surface.calls);
  });
});
