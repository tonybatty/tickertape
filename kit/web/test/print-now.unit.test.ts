import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { MUNBYN_ITPP047, createPrintNow, shelfFromSearch, wantsPrintNow, withoutPrintNow, type UsbLike } from "../src/index.js";
import { usePrinting } from "../src/vue/use-printing.js";
import { createFakeClock } from "./fake-clock.js";
import { createFakeUsb, type FakeDeviceSpec } from "./fake-usb.js";
import { createMemorySurface } from "./memory-surface.js";

// Feature: print-now, Properties 1 to 8.

const DOC = { version: CURRENT_VERSION, parts: [{ name: "textLine", text: [{ text: "Hello", bold: false }] }] } as unknown as ReceiptDocument;
const PRINTER: FakeDeviceSpec = { vendorId: 0x0416, productId: 0x5011, interfaceClass: 7, known: true };

function setup(devices: FakeDeviceSpec[], over: { claim?: "ok" | "refuse" } = {}) {
  const clock = createFakeClock();
  const fake = createFakeUsb({ devices, chooser: "pick-first", claim: over.claim ?? "ok", clock });
  // The chooser must never be asked: a call throws.
  const usb: UsbLike = {
    ...fake.usb,
    requestDevice: () => {
      throw new Error("requestDevice was called");
    },
  };
  const printing = usePrinting({
    document: DOC,
    profile: MUNBYN_ITPP047,
    appName: "test",
    env: { usb, isSecureContext: true },
    surface: () => createMemorySurface(),
    clock,
    reducedMotion: () => true,
  });
  return { fake, printing };
}

describe("Property 2: parameter reading", () => {
  it("print=now is the only value that starts a print", () => {
    expect(wantsPrintNow("?print=now")).toBe(true);
    expect(wantsPrintNow("?a=1&print=now&b=2")).toBe(true);
    for (const search of ["", "?print=NOW", "?print=1", "?print=", "?print=now2", "?printer=now", "?x=print=now"]) expect(wantsPrintNow(search)).toBe(false);
  });
  it("the shelf is 1, 3 or 5, and 5 for anything else", () => {
    expect(shelfFromSearch("?shelf=1")).toBe(1);
    expect(shelfFromSearch("?print=now&shelf=3")).toBe(3);
    expect(shelfFromSearch("?shelf=5")).toBe(5);
    for (const search of ["", "?shelf=", "?shelf=2", "?shelf=0", "?shelf=15", "?shelf=abc", "?shelf=-1", "?shelf=1.0"]) expect(shelfFromSearch(search)).toBe(5);
  });
});

describe("Property 8: clean address", () => {
  it("removes print=now and keeps the other parameters and the hash", () => {
    expect(withoutPrintNow("https://x.test/paper/?print=now")).toBe("/paper/");
    expect(withoutPrintNow("https://x.test/stories/?print=now&shelf=3#top")).toBe("/stories/?shelf=3#top");
    expect(withoutPrintNow("https://x.test/stories/?shelf=1&print=now")).toBe("/stories/?shelf=1");
  });
  it("a reload at the cleaned address does not print", async () => {
    const start = createPrintNow();
    const history = { replaceState: (_d: unknown, _u: string, url: string) => (address.href = new URL(url, address.href).href) };
    const address = { href: "https://x.test/paper/?print=now&a=1" };
    let runs = 0;
    const run = async () => void (runs += 1);
    expect(await start({ address, history, run })).toBe(true);
    expect(address.href).toBe("https://x.test/paper/?a=1");
    // A reload is a new page, so a new once flag, and the cleaned address.
    expect(await createPrintNow()({ address, history, run })).toBe(false);
    expect(runs).toBe(1);
  });
});

describe("Property 1: exactly once", () => {
  it("a second start in the same page does nothing, also while the first is running", async () => {
    const start = createPrintNow();
    const history = { replaceState: () => undefined };
    const address = { href: "https://x.test/paper/?print=now" };
    let runs = 0;
    const run = async () => void (runs += 1);
    const [a, b] = await Promise.all([start({ address, history, run }), start({ address, history, run })]);
    expect([a, b]).toEqual([true, false]);
    expect(runs).toBe(1);
  });
  it("cleans the address even when the job throws", async () => {
    const start = createPrintNow();
    const urls: string[] = [];
    await start({ address: { href: "https://x.test/p/?print=now" }, history: { replaceState: (_d, _u, url) => void urls.push(url) }, run: () => Promise.reject(new Error("x")) });
    expect(urls).toEqual(["/p/"]);
  });
});

describe("Properties 3 to 5, 7: which printer", () => {
  it("uses the allowed printer, once, closes it, and shows no note", async () => {
    const { fake, printing } = setup([PRINTER]);
    const state = await printing.printNow();
    expect(state.kind).toBe("done");
    expect(fake.received().length).toBeGreaterThan(0);
    expect(fake.log.filter((l) => l === "open")).toHaveLength(1);
    expect(fake.log).toContain("close");
    expect(fake.log.some((l) => l.startsWith("requestDevice"))).toBe(false);
    expect(printing.fallbackNote.value).toBe(false);
  });

  it("falls back to the screen when no printer is allowed, without asking the chooser", async () => {
    const { fake, printing } = setup([{ ...PRINTER, known: false }]);
    const state = await printing.printNow();
    expect(state.kind).toBe("done");
    expect(fake.received().length).toBe(0);
    expect(printing.fallbackNote.value).toBe(true);
    expect(printing.receiptShown.value).toBe(true);
  });

  it("falls back to the screen when the printer is in use, and still closes it", async () => {
    const { fake, printing } = setup([PRINTER], { claim: "refuse" });
    await printing.printNow();
    expect(printing.fallbackNote.value).toBe(true);
    expect(printing.receiptShown.value).toBe(true);
    expect(fake.log).toContain("close");
  });

  it("falls back when the browser has no USB at all", async () => {
    const printing = usePrinting({ document: DOC, profile: MUNBYN_ITPP047, appName: "test", env: {}, surface: () => createMemorySurface(), clock: createFakeClock(), reducedMotion: () => true });
    await printing.printNow();
    expect(printing.fallbackNote.value).toBe(true);
    expect(printing.receiptShown.value).toBe(true);
  });

  it("can print again after the job: the device is free", async () => {
    const { fake, printing } = setup([PRINTER]);
    await printing.printNow();
    await printing.printNow();
    expect(fake.log.filter((l) => l === "open")).toHaveLength(2);
    expect(fake.log.filter((l) => l === "close")).toHaveLength(2);
  });
});

describe("Property 6: no animation frame", () => {
  it("finishes in an environment where requestAnimationFrame never fires", async () => {
    const g = globalThis as unknown as Record<string, unknown>;
    const before = { raf: g.requestAnimationFrame, hidden: g.document };
    let asked = 0;
    g.requestAnimationFrame = () => {
      asked += 1;
      return 0; // never calls back
    };
    try {
      const { fake, printing } = setup([PRINTER]);
      const state = await printing.printNow();
      expect(state.kind).toBe("done");
      expect(fake.received().length).toBeGreaterThan(0);
      expect(asked).toBe(0);
    } finally {
      g.requestAnimationFrame = before.raf;
    }
  });
});
