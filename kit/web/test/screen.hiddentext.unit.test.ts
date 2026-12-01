import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { expect, test } from "vitest";
import { MUNBYN_ITPP047 } from "../src/index.js";
import { ScreenPrinter, usePrinting } from "../src/vue/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createMemorySurface } from "./memory-surface.js";

const document = {
  version: CURRENT_VERSION,
  parts: [
    { name: "textLine", text: [{ text: "Milk", bold: false }] },
    { name: "cut", style: "tear" },
    { name: "textLine", text: [{ text: "Phone the dentist", bold: false }] },
    { name: "cut", style: "tear" },
  ],
} as unknown as ReceiptDocument;

const html = (plainText: string) => renderToString(createSSRApp({ render: () => h(ScreenPrinter, { plainText }) }));

// Requirement 5.9: the text copy for screen readers keeps the torn stub's words.
test("the hidden text copy holds the same text after a stub is torn", async () => {
  const surface = createMemorySurface();
  const printing = usePrinting({ document, profile: MUNBYN_ITPP047, appName: "stub-test", env: {}, surface: () => surface, clock: createFakeClock() });
  const state = await printing.print();
  expect(state.kind).toBe("done");
  const before = printing.plainText.value;
  const beforeHtml = await html(before);
  expect(printing.stubs.tearPoints()).toHaveLength(2);
  expect(printing.stubs.tearOffAt(0)).toBe(true);
  expect(printing.plainText.value).toBe(before);
  const afterHtml = await html(printing.plainText.value);
  expect(afterHtml).toBe(beforeHtml);
  expect(afterHtml).toContain("Phone the dentist");
});
