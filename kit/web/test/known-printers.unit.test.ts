import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { GENERIC_58MM, KNOWN_PRINTERS, loadChoice, lookupPrinter, printerKey, saveChoice, type StorageLike } from "../src/index.js";
import { usePrinting } from "../src/vue/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createFakeUsb, type FakeDeviceSpec } from "./fake-usb.js";
import { createMemorySurface } from "./memory-surface.js";

// printer-settings spec, properties 1 to 5, and print-controls spec, property 2: a connection never prints.

const document: ReceiptDocument = {
  version: CURRENT_VERSION,
  parts: [{ name: "textLine", text: [{ text: "Tea", bold: false }] }],
} as unknown as ReceiptDocument;

class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

const throwing: StorageLike = {
  getItem: () => {
    throw new Error("no");
  },
  setItem: () => {
    throw new Error("no");
  },
};

const MUNBYN: FakeDeviceSpec = { vendorId: 0x0fe6, productId: 0x811e, interfaceClass: 7, known: true, manufacturerName: "MUNBYN", productName: "ITPP047" };
const UNKNOWN: FakeDeviceSpec = { vendorId: 0x1234, productId: 0x5678, interfaceClass: 7, known: true, productName: "Thermal printer" };

function hook(spec: FakeDeviceSpec, storage: StorageLike = new MemoryStorage()) {
  const clock = createFakeClock();
  const fake = createFakeUsb({ devices: [spec], chooser: "pick-first", claim: "ok", clock });
  const printing = usePrinting({
    document,
    profile: GENERIC_58MM,
    appName: "unit-test",
    env: { usb: fake.usb, isSecureContext: true },
    surface: () => createMemorySurface(),
    clock,
    storage,
  });
  return { printing, fake, storage };
}

describe("known printers", () => {
  test("the key is four hex digits each, vendor then product", () => {
    expect(printerKey({ vendorId: 0x4b8, productId: 0xe28 })).toBe("04b8:0e28");
  });

  test("one list: no other source file in kit/web names the ITPP047 with USB ids", () => {
    const dir = new URL("../src/", import.meta.url).pathname;
    const files = readdirSync(dir).filter((n) => n.endsWith(".ts") && n !== "known-printers.ts");
    for (const name of files) expect(readFileSync(join(dir, name), "utf8"), name).not.toMatch(/productId:\s*0x/);
    expect(KNOWN_PRINTERS.map((p) => p.name)).toContain("MUNBYN ITPP047");
  });

  test("the MUNBYN is recognised by the name it reports, and an unknown printer is not", () => {
    expect(lookupPrinter(MUNBYN)?.name).toBe("MUNBYN ITPP047");
    expect(lookupPrinter(UNKNOWN)).toBeNull();
  });

  test("a bad or throwing storage gives no choice, never an error", () => {
    const junk = new MemoryStorage();
    junk.setItem("tickertape.printer.1234:5678", "{not json");
    expect(loadChoice(junk, "1234:5678")).toBeNull();
    junk.setItem("tickertape.printer.1234:5678", '{"paperMm":80,"printWidth":384}');
    expect(loadChoice(junk, "1234:5678")).toBeNull();
    expect(loadChoice(throwing, "1234:5678")).toBeNull();
    expect(() => saveChoice(throwing, "1234:5678", { paperMm: 80, printWidth: 576 })).not.toThrow();
  });
});

describe("connecting", () => {
  test("a known printer sets 80 mm and 576 dots at once, says Recognised, and the connection prints nothing", async () => {
    const { printing, fake } = hook(MUNBYN);
    await printing.connect();
    expect(fake.received().length).toBe(0);
    expect(printing.printer.value?.recognised).toBe("MUNBYN ITPP047");
    expect(printing.needsPaper.value).toBe(false);
    expect(printing.profile.value.web.paperMm).toBe(80);
    expect(printing.profile.value.printer.printHeadWidth).toBe(576);
    await printing.print();
    expect(fake.received().length).toBeGreaterThan(0);
  });

  test("an unknown printer asks first; Print sends nothing until a paper is chosen, and the choice is remembered", async () => {
    const storage = new MemoryStorage();
    const first = hook(UNKNOWN, storage);
    await first.printing.connect();
    expect(first.printing.needsPaper.value).toBe(true);
    await first.printing.print();
    expect(first.fake.received().length).toBe(0);
    first.printing.choosePaper(80);
    expect(first.printing.needsPaper.value).toBe(false);
    expect(first.printing.profile.value.printer.printHeadWidth).toBe(576);
    await first.printing.print();
    expect(first.fake.received().length).toBeGreaterThan(0);

    const again = hook(UNKNOWN, storage);
    await again.printing.connect();
    expect(again.printing.needsPaper.value).toBe(false);
    expect(again.printing.profile.value.web.paperMm).toBe(80);
  });

  test("the width test prints only when pressed, to the connected printer", async () => {
    const { printing, fake } = hook(UNKNOWN);
    await printing.connect();
    expect(fake.received().length).toBe(0);
    await printing.widthTest();
    expect(fake.received().length).toBeGreaterThan(0);
  });
});
