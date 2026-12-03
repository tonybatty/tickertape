import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { MUNBYN_ITPP047, type Clock } from "../src/index.js";
import { usePrinting } from "../src/vue/index.js";
import { createMemorySurface } from "./memory-surface.js";

// Feature: printer-sound. Property 11: the hooks (Requirements 2.1, 3.3, 4.3).

const document = {
  version: CURRENT_VERSION,
  parts: Array.from({ length: 6 }, () => ({ name: "textLine", text: [{ text: "Hello", bold: false }] })),
} as unknown as ReceiptDocument;

const instant: Clock = { sleep: () => Promise.resolve() };

function recorder() {
  const steps: [number, number][] = [];
  let cuts = 0;
  return { steps, cuts: () => cuts, sound: { step: (share: number, ms: number) => void steps.push([share, ms]), cut: () => void (cuts += 1) } };
}

function hook(sound: ReturnType<typeof recorder>["sound"], o: { reducedMotion?: () => boolean; surface?: ReturnType<typeof createMemorySurface> } = {}) {
  const surface = o.surface ?? createMemorySurface();
  return usePrinting({
    document,
    profile: MUNBYN_ITPP047,
    appName: "sound-hooks-test",
    env: {},
    surface: () => surface,
    clock: instant,
    sound,
    ...(o.reducedMotion !== undefined ? { reducedMotion: o.reducedMotion } : {}),
  });
}

describe("the sound hooks", () => {
  test("a screen job plays one step sound for each waited step, with its share and wait, then one cut", async () => {
    const r = recorder();
    const printing = hook(r.sound);
    await printing.print();
    expect(printing.job.value.kind).toBe("done");
    expect(r.steps.length).toBeGreaterThan(0);
    for (const [share, ms] of r.steps) {
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThanOrEqual(1);
      expect(ms).toBeGreaterThan(0);
    }
    expect(r.cuts()).toBe(1);
  });

  test("reduced motion has no feed steps but still has the cut", async () => {
    const r = recorder();
    await hook(r.sound, { reducedMotion: () => true }).print();
    expect(r.steps).toEqual([]);
    expect(r.cuts()).toBe(1);
  });

  test("a failed job has no cut", async () => {
    const r = recorder();
    const surface = createMemorySurface();
    surface.paintTile = () => {
      throw new Error("draw failed");
    };
    const printing = hook(r.sound, { surface });
    await printing.print();
    expect(printing.job.value.kind).toBe("failed");
    expect(r.cuts()).toBe(0);
  });

  test("a tap that finishes the feed plays no more steps", async () => {
    const r = recorder();
    let release: () => void = () => {};
    let first = true;
    const clock: Clock = {
      sleep: () => {
        if (!first) return Promise.resolve();
        first = false;
        return new Promise<void>((resolve) => (release = resolve));
      },
    };
    const surface = createMemorySurface();
    const printing = usePrinting({ document, profile: MUNBYN_ITPP047, appName: "sound-hooks-test", env: {}, surface: () => surface, clock, sound: r.sound });
    const job = printing.print();
    await Promise.resolve();
    await Promise.resolve();
    expect(printing.finishFeed()).toBe(true);
    release();
    await job;
    expect(r.steps).toHaveLength(1);
  });

  test("a sound that throws does not stop the paper", async () => {
    const printing = hook({
      step: () => {
        throw new Error("no audio");
      },
      cut: () => {
        throw new Error("no audio");
      },
    });
    await printing.print();
    expect(printing.job.value.kind).toBe("done");
  });
});
