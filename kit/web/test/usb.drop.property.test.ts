import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { arbDocument, arbProfile, webProfile } from "./screen-helpers.js";
import { runOverUsb } from "./usb-helpers.js";

// Feature: browser-printing, Property 20: A cable pulled halfway is a failed job
// Validates: Requirements 13.2, 13.3, 13.4, 13.5

describe("a cable pulled halfway", () => {
  test("Property 20: A cable pulled halfway is a failed job, below the byte count the job fails with a prefix, at or above it the job is done", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, fc.nat(), async (document, profile, pick) => {
        const whole = await runOverUsb({ document, profile });
        expect(whole.state).toEqual({ kind: "done" });
        const count = whole.bytes.length;
        // Every edge is hit: 0, the last byte short, the exact count, one over.
        const n = [0, count - 1, count, count + 1, pick % (count + 1)][pick % 5]!;

        const run = await runOverUsb({ document, profile, fake: { dropAfterBytes: n } });
        const held = run.fake.received();
        if (n < count) {
          expect(run.state.kind).toBe("failed");
          expect(held.length).toBeLessThanOrEqual(n);
          expect(held).toEqual(run.bytes.slice(0, held.length));
        } else {
          expect(run.state).toEqual({ kind: "done" });
          expect(held).toEqual(run.bytes);
        }
      }),
      { numRuns: 100 },
    );
  });

  test("Property 20: A cable pulled halfway is a failed job, every N from 0 to the byte count, for one small job", async () => {
    const profile = webProfile({ width: 384, chunkBytes: 128 });
    const document = { version: 1, parts: [{ name: "textLine", text: [{ text: "Hi", bold: false }] }] } as never;
    const whole = await runOverUsb({ document, profile });
    const count = whole.bytes.length;
    const step = Math.max(1, Math.floor(count / 60));
    const every: number[] = [];
    for (let n = 0; n < count; n += step) every.push(n);
    every.push(count - 1, count);
    for (const n of every) {
      const run = await runOverUsb({ document, profile, fake: { dropAfterBytes: n } });
      const held = run.fake.received();
      if (n < count) expect(run.state.kind, `N ${n}`).toBe("failed");
      else expect(run.state, `N ${n}`).toEqual({ kind: "done" });
      expect(held).toEqual(run.bytes.slice(0, Math.min(n, count)));
    }
  });

  test("Property 20: A cable pulled halfway is a failed job, a refused claim is failed with in-use and no byte is written", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        const run = await runOverUsb({ document, profile, fake: { claim: "refuse" } });
        expect(run.state).toEqual({ kind: "failed", reason: "in-use" });
        expect(run.fake.received().length).toBe(0);
      }),
      { numRuns: 100 },
    );
  });

  test("Property 20: A cable pulled halfway is a failed job, a rejected open gives in-use", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        const run = await runOverUsb({ document, profile, fake: { open: "refuse" } });
        expect(run.state).toEqual({ kind: "failed", reason: "in-use" });
        expect(run.fake.received().length).toBe(0);
      }),
      { numRuns: 100 },
    );
  });

  test("Property 20: A cable pulled halfway is a failed job, a disconnect during the job gives unplugged", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, async (document) => {
        const profile = webProfile({ width: 384, chunkBytes: 128 });
        let fired = false;
        const run = await runOverUsb({
          document,
          profile,
          onState: (state, fake) => {
            if (!fired && state.kind === "sending" && state.accepted === 1) {
              fired = true;
              fake.fire("disconnect");
            }
          },
        });
        // A job of one chunk is over before the cable can be pulled.
        if (fired) expect(run.state).toEqual({ kind: "failed", reason: "unplugged" });
        else expect(run.state).toEqual({ kind: "done" });
      }),
      { numRuns: 100 },
    );
  });
});
