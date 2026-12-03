import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createPrintNow, shelfFromSearch, type UsbLike } from "@tickertape/web";
import { createFakeUsb, type FakeDeviceSpec } from "../../../kit/web/test/fake-usb.js";
import { loadMemory } from "../src/settings.js";
import { printNowOutcome } from "../src/print-now.js";
import { FakeStorage } from "./helpers/fake-storage.js";
import { fixedLibrary, makeStory } from "./helpers/stories.js";

// Feature: print-now, Properties 2, 9 and 10 for the Story dispenser. The printer and address parts are tested in kit/web.

const source = (name: string): string => readFileSync(fileURLToPath(new URL(`../src/${name}`, import.meta.url)), "utf8");
const input = (stories = fixedLibrary(), shelf: 1 | 3 | 5 = 5) => ({ stories, shelf, darkTales: true, memory: loadMemory(new FakeStorage(), stories), random: () => 0.5 });

describe("the shelf of print now", () => {
  it("reads shelf=1, 3 and 5, and falls back to 5", () => {
    expect(["?shelf=1", "?shelf=3", "?shelf=5", "", "?shelf=2", "?shelf=x"].map(shelfFromSearch)).toEqual([1, 3, 5, 5, 5, 5]);
  });
  it("prints a story from that shelf", () => {
    for (const shelf of [1, 3, 5] as const) {
      const outcome = printNowOutcome({ ...input(fixedLibrary(), shelf), darkTales: false });
      expect(outcome.kind).toBe("story");
      if (outcome.kind === "story") expect(outcome.story.shelf).toBe(shelf);
    }
  });
});

describe("an empty shelf", () => {
  it("takes the first choice offered", () => {
    const stories = [makeStory({ id: "only", shelf: 3, mark: "neither" })];
    const outcome = printNowOutcome(input(stories, 5));
    expect(outcome.kind).toBe("story");
    if (outcome.kind === "story") expect(outcome.story.id).toBe("only");
  });
  it("a shelf with no dark tale takes the first offered choice, the dark tale on the nearest shelf", () => {
    const outcome = printNowOutcome(input(fixedLibrary(), 1));
    expect(outcome.kind).toBe("story");
    if (outcome.kind === "story") expect(outcome.story.mark === "neither").toBe(false);
  });
  it("a build with no stories prints nothing", () => {
    expect(printNowOutcome(input([], 5)).kind).toBe("offer");
  });
});

describe("the dispenser with print=now, once and clean", () => {
  const PRINTER: FakeDeviceSpec = { vendorId: 0x0416, productId: 0x5011, interfaceClass: 7, known: true };
  it("two starts print one story and clean the address, keeping shelf", async () => {
    const fake = createFakeUsb({ devices: [PRINTER], chooser: "pick-first", claim: "ok", clock: { sleep: async () => {} } });
    const usb: UsbLike = { ...fake.usb, requestDevice: () => Promise.reject(new Error("chooser")) };
    void usb;
    const start = createPrintNow();
    let href = "https://x.test/stories/?print=now&shelf=3";
    let runs = 0;
    const o = {
      address: { get href() { return href; } },
      history: { replaceState: (_d: unknown, _u: string, url: string) => void (href = new URL(url, href).href) },
      run: async () => void (runs += 1),
    };
    await Promise.all([start(o), start(o)]);
    expect(runs).toBe(1);
    expect(href).toBe("https://x.test/stories/?shelf=3");
    expect(await createPrintNow()(o)).toBe(false);
  });
});

describe("without print=now", () => {
  it("the page code path is the button path: only a mounted printNow option starts anything", () => {
    const app = source("app.ts");
    expect(app.match(/printNow/g)!.length).toBeGreaterThan(0);
    expect(app).toMatch(/const auto = options\.printNow;\s+if \(auto !== undefined\)/);
    const main = source("main.ts");
    expect(main).toContain("wantsPrintNow(window.location.search)");
    expect(main).toContain(": undefined;");
    expect(main).toContain("...(printNow !== undefined ? { printNow } : {})");
  });
});
