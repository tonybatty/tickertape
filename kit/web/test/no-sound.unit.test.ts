import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { MUNBYN_ITPP047, type Clock } from "../src/index.js";
import { usePrinting } from "../src/vue/index.js";
import { createMemorySurface } from "./memory-surface.js";

const document = {
  version: CURRENT_VERSION,
  parts: Array.from({ length: 6 }, () => ({ name: "textLine", text: [{ text: "Hello", bold: false }] })),
} as unknown as ReceiptDocument;
const instant: Clock = { sleep: () => Promise.resolve() };

// Feature: no-sound. Property 1: no AudioContext is created during a print (Requirement 2.1).
// Property 3: no source file names AudioContext (Requirement 2.2).

const created: string[] = [];
const g = globalThis as Record<string, unknown>;
const saved = { a: g["AudioContext"], w: g["webkitAudioContext"] };
afterEach(() => {
  g["AudioContext"] = saved.a;
  g["webkitAudioContext"] = saved.w;
  created.length = 0;
});

describe("no audio", () => {
  test("a full screen print, with its feed steps and its cut, creates no AudioContext", async () => {
    const Fake = function () {
      created.push("AudioContext");
    };
    g["AudioContext"] = Fake;
    g["webkitAudioContext"] = Fake;
    for (const reduced of [false, true]) {
      const surface = createMemorySurface();
      const printing = usePrinting({ document, profile: MUNBYN_ITPP047, appName: "no-sound-test", env: {}, surface: () => surface, clock: instant, reducedMotion: () => reduced });
      await printing.print();
      expect(printing.job.value.kind).toBe("done");
    }
    expect(created).toEqual([]);
  });

  test("no source file under kit, apps, site or story-library src names AudioContext", () => {
    const root = join(__dirname, "..", "..", "..");
    const hits: string[] = [];
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        if (name === "node_modules" || name === "dist" || name.startsWith(".")) continue;
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|vue|html|css)$/.test(name) && !path.endsWith("no-sound.unit.test.ts") && /AudioContext/.test(readFileSync(path, "utf8"))) hits.push(path);
      }
    };
    for (const dir of ["kit", "apps", "site", "story-library"]) walk(join(root, dir));
    expect(hits).toEqual([]);
  });
});
