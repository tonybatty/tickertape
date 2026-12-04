import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { expect, it } from "vitest";
import { MUNBYN_ITPP047 } from "../src/index.js";
import { usePrinting } from "../src/vue/use-printing.js";
import { createFakeClock } from "./fake-clock.js";
import { createMemorySurface } from "./memory-surface.js";

// Feature: front-exit-printer, Property 9 (Requirement 5.3): a page that waits before it prints can take the last receipt off the paper at once.
const DOC = { version: CURRENT_VERSION, parts: [{ name: "textLine", text: [{ text: "Hello", bold: false }] }] } as unknown as ReceiptDocument;

it("clearSlip clears the screen paper and starts no job", () => {
  const surface = createMemorySurface();
  const printing = usePrinting({ document: DOC, profile: MUNBYN_ITPP047, appName: "test", env: { isSecureContext: true }, surface: () => surface, clock: createFakeClock(), reducedMotion: () => true });
  printing.clearSlip();
  expect(surface.calls).toEqual(["clear"]);
  expect(printing.job.value.kind).toBe("idle");
});
