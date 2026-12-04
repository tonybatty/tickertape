import { describe, expect, test } from "vitest";
import { startDemo, sampleDocument } from "../demo/demo.js";
import { createFakeClock } from "./fake-clock.js";
import { createMemorySurface } from "./memory-surface.js";

// Requirements 19.2, 19.3. The demo's flow, with a Memory_Surface and the fake Clock.

const canPrint = { usb: {}, isSecureContext: true };
const cannotPrint = { isSecureContext: true };

describe("the demo flow", () => {
  test("the sample receipt has parts", () => {
    expect(sampleDocument.parts.length).toBeGreaterThan(3);
  });

  test("Connect a printer shows from the start, and one print leaves a Slip on the screen", async () => {
    const surface = createMemorySurface();
    const demo = startDemo({ surface, clock: createFakeClock(), env: canPrint });
    expect(demo.controlsVisible().PrinterConnect).toBe(true);
    const state = await demo.print();
    expect(state.kind).toBe("done");
    expect(surface.joined().height).toBeGreaterThan(0);
    expect(demo.controlsVisible().PrinterConnect).toBe(true);
  });

  test("in a browser that cannot print, Connect a printer stays hidden", async () => {
    const surface = createMemorySurface();
    const demo = startDemo({ surface, clock: createFakeClock(), env: cannotPrint });
    await demo.print();
    expect(surface.joined().height).toBeGreaterThan(0);
    expect(demo.controlsVisible().PrinterConnect).toBe(false);
    expect(demo.controlsVisible().BrowserNote).toBe(true);
  });
});
