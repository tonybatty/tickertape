import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { describe, expect, test } from "vitest";
import { MUNBYN_ITPP047, STUB_TEXT } from "../src/index.js";
import { ScreenPrinter, usePrinting } from "../src/vue/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createMemorySurface } from "./memory-surface.js";

// fix-torn-label: once the slip is torn off, no button says it can be torn off.
const document = {
  version: CURRENT_VERSION,
  parts: [
    { name: "textLine", text: [{ text: "Milk", bold: false }] },
    { name: "cut", style: "tear" },
    { name: "textLine", text: [{ text: "Bread", bold: false }] },
    { name: "cut", style: "tear" },
  ],
} as unknown as ReceiptDocument;

const printer = { tearPoints: () => [{ style: "tear" as const, row: 10 }], tearOffAt: () => true };
const html = (props: Record<string, unknown>) => renderToString(createSSRApp({ render: () => h(ScreenPrinter, props) }));

describe("the tear-off buttons after the slip is torn off", () => {
  test("a slip on the paper offers Tear off slip and its stubs", async () => {
    const out = await html({ surfaceReady: true, printer, plainText: "Milk" });
    expect(out).toContain("Tear off slip");
    expect(out).toContain("Tear off stub 1 of 1");
  });

  test("a torn slip says so, the button is disabled, and no stub can be torn", async () => {
    const out = await html({ surfaceReady: true, slipTorn: true, printer, plainText: "Milk" });
    expect(out).not.toContain("Tear off");
    expect(out).toContain(STUB_TEXT.slipTornButton);
    expect(out).toMatch(/<button[^>]*disabled[^>]*>Slip torn off<\/button>/);
  });

  test("usePrinting.slipTorn is false, true after tearOff, false after the next print", async () => {
    const printing = usePrinting({ document, profile: MUNBYN_ITPP047, appName: "torn-test", env: {}, surface: () => createMemorySurface(), clock: createFakeClock() });
    expect(printing.slipTorn.value).toBe(false);
    await printing.print();
    expect(printing.tearOff()).toBe(true);
    expect(printing.slipTorn.value).toBe(true);
    expect(printing.tearOff()).toBe(false);
    await printing.print();
    expect(printing.slipTorn.value).toBe(false);
  });
});
