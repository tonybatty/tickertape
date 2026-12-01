import fc from "fast-check";
import { afterEach, describe, expect, test, vi } from "vitest";
import { arbDocument, arbProfile } from "./screen-helpers.js";
import { runOverUsb } from "./usb-helpers.js";

// Feature: browser-printing, Property 19: A cancelled chooser is never a failure
// Validates: Requirement 13.6
// The status line half (`statusNoPrinter`) is checked in task 13.1 with `statusView`.

afterEach(() => vi.restoreAllMocks());

describe("a cancelled chooser", () => {
  test("Property 19: A cancelled chooser is never a failure, ends in no-printer-chosen, never failed, and writes nothing to the console", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => undefined));
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, fc.boolean(), async (document, profile, withOtherDevice) => {
        const devices = withOtherDevice ? [{ vendorId: 0x7777, productId: 9, interfaceClass: 3, known: true }] : [];
        const run = await runOverUsb({ document, profile, fake: { devices, chooser: "cancel" } });
        expect(run.state).toEqual({ kind: "no-printer-chosen" });
        expect(run.states.some((s) => s.kind === "failed")).toBe(false);
        expect(run.fake.received().length).toBe(0);
      }),
      { numRuns: 100 },
    );
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });
});
