import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "vue/server-renderer";
import { CUT_MS, MUNBYN_ITPP047, type Clock } from "../src/index.js";
import { ScreenPrinter, usePrinting } from "../src/vue/index.js";
import { createMemorySurface } from "./memory-surface.js";

// Feature: press-slot, Properties 8 to 11: reduced motion, failed job, layout restored, cut styling.
// Validates: Requirements 1.9, 1.10, 1.11, 3.1 to 3.4, 4.1

const document: ReceiptDocument = {
  version: CURRENT_VERSION,
  parts: [{ name: "textLine", text: [{ text: "Hello", bold: false }] }],
} as unknown as ReceiptDocument;

/** A clock that answers at once, except the cut: that sleep waits until `endCut` is called. */
function cutClock(): Clock & { endCut(): void; sleeps: number[] } {
  let end: () => void = () => {};
  const sleeps: number[] = [];
  return {
    sleeps,
    sleep: (ms) => {
      sleeps.push(ms);
      return ms === CUT_MS ? new Promise<void>((resolve) => (end = resolve)) : Promise.resolve();
    },
    endCut: () => end(),
  };
}

function hook(o: { clock: Clock; reducedMotion?: () => boolean; surface?: ReturnType<typeof createMemorySurface> }) {
  const surface = o.surface ?? createMemorySurface();
  return usePrinting({
    document,
    profile: MUNBYN_ITPP047,
    appName: "press-slot-test",
    env: {},
    surface: () => surface,
    clock: o.clock,
    ...(o.reducedMotion !== undefined ? { reducedMotion: o.reducedMotion } : {}),
  });
}

describe("Property 10: layout restored", () => {
  test("the window shows through the 900 ms cut and goes after it", async () => {
    const clock = cutClock();
    const printing = hook({ clock });
    const job = printing.print();
    expect(printing.windowing.value).toBe(true);
    await job;
    expect(printing.job.value.kind).toBe("done");
    expect(printing.windowing.value).toBe(true);
    expect(printing.cutting.value).toBe(true);
    expect(clock.sleeps).toContain(900);
    clock.endCut();
    await nextTick();
    await Promise.resolve();
    expect(printing.windowing.value).toBe(false);
    expect(printing.cutting.value).toBe(false);
  });

  test("the cut is 900 ms", () => {
    expect(CUT_MS).toBe(900);
  });
});

describe("Property 8: reduced motion", () => {
  test("no window, no cut and no sleep", async () => {
    const clock = cutClock();
    const printing = hook({ clock, reducedMotion: () => true });
    const job = printing.print();
    expect(printing.windowing.value).toBe(false);
    await job;
    expect(printing.windowing.value).toBe(false);
    expect(printing.cutting.value).toBe(false);
    expect(clock.sleeps).toEqual([]);
  });
});

describe("Property 9: a failed job has no cut", () => {
  test("the window closes at once and no cut sleep is asked for", async () => {
    const clock = cutClock();
    const surface = createMemorySurface();
    surface.paintTile = () => {
      throw new Error("draw failed");
    };
    const printing = hook({ clock, surface });
    await printing.print();
    expect(printing.job.value.kind).toBe("failed");
    expect(printing.windowing.value).toBe(false);
    expect(printing.cutting.value).toBe(false);
    expect(clock.sleeps).not.toContain(900);
  });
});

describe("Control: the tear buttons wait for the window to close", () => {
  const render = (props: Record<string, unknown>): Promise<string> => renderToString(createSSRApp({ render: () => h(ScreenPrinter, props) }));

  test("a window hides the tear button and marks the press", async () => {
    const shown = await render({ surfaceReady: true });
    // The sound plate (printer-sound spec) is a button too and stays; the tear button is the one that waits.
    expect(shown.match(/<button/g)).toHaveLength(2);
    const windowed = await render({ surfaceReady: true, window: true, cut: true });
    expect(windowed.match(/<button/g)).toHaveLength(1);
    expect(windowed).toContain("tt-press-sound");
    expect(windowed).toContain('data-window="on"');
    expect(windowed).toContain('data-cut="on"');
    expect(shown).not.toContain("data-window");
  });
});

describe("Property 11: cut styling and the removed rise", () => {
  const css = readFileSync(new URL("../src/press.css", import.meta.url), "utf8");

  test("the old short rise is gone", () => {
    expect(css).not.toContain("tt-proof-rise");
  });

  test("the knife is 3 px, dashed, 220 ms and accelerating", () => {
    expect(css).toMatch(/height: 3px/);
    expect(css).toMatch(/animation: tt-knife 220ms ease-in/);
    expect(css).toMatch(/repeating-linear-gradient\(90deg/);
  });

  test("the jolt has its keyframes at 25, 31, 40, 50 and 62 percent, linear, 900 ms", () => {
    expect(css).toMatch(/animation: tt-jolt 900ms linear/);
    const block = css.slice(css.indexOf("@keyframes tt-jolt"));
    expect(block).toMatch(/0%,\s*25% \{\s*translate: 0 0;/);
    expect(block).toContain("31% {\n      translate: 2px -6px;");
    expect(block).toContain("40% {\n      translate: -1px 3px;");
    expect(block).toContain("50% {\n      translate: 0 -1px;");
    expect(block).toMatch(/62%,\s*100% \{\s*translate: 0 0;/);
  });

  test("the body is 67 px with a 6 px lip, and the lamp is 20 px above the bottom", () => {
    expect(css).toContain("--tt-body-h: 67px");
    expect(css).toContain("--tt-lip: 6px");
    expect(css).toMatch(/\.tt-press-lamp \{\s*top: auto;\s*bottom: 20px;/);
  });
});
