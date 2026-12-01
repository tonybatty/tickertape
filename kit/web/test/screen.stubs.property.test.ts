import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { removeRows, tileCount, type ScreenPrinter } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createGatedClock } from "./gated-clock.js";
import { printDocument, webProfile } from "./screen-helpers.js";
import { arbStubDocument, marksOf } from "./stubs.helpers.js";

const bytesOf = (bitmap: { data: Uint8Array }) => Array.from(bitmap.data);

// Feature: stub-additions, Property 10: A stub tears off where it is tapped
describe("Property 10: A stub tears off where it is tapped", () => {
  test("tearOffAt removes exactly the stub below the mark, once, and tearOff still detaches the rest", async () => {
    await fc.assert(
      fc.asyncProperty(arbStubDocument, fc.constantFrom(384 as const, 576 as const), fc.nat(), async (document, width, pick) => {
        const profile = webProfile({ width });
        const marks = marksOf(document, profile);
        let heard = 0;
        const printed = await printDocument({
          document,
          profile,
          clock: createFakeClock(),
          prepare: (printer) => {
            printer.setCutMarks(marks);
            printer.onTear(() => void heard++);
          },
        });
        expect(printed.state.kind).toBe("done");
        const points = printed.printer.tearPoints();
        expect(points).toEqual(marks);
        const index = pick % points.length;
        const end = marks[index + 1]?.row ?? printed.bitmap.height;
        const want = removeRows(printed.bitmap, marks[index]!.row, end);
        const callsBefore = printed.surface.calls.length;

        expect(printed.printer.tearOffAt(index)).toBe(true);
        expect(heard).toBe(1);
        const joined = printed.surface.joined();
        expect(joined.height).toBe(want.height);
        expect(bytesOf(joined)).toEqual(bytesOf(want));
        expect(bytesOf({ data: joined.data.subarray(0, marks[index]!.row * (joined.width / 8)) })).toEqual(
          bytesOf({ data: printed.bitmap.data.subarray(0, marks[index]!.row * (joined.width / 8)) }),
        );
        expect(printed.printer.tearPoints()).toHaveLength(points.length - 1);
        expect(printed.surface.calls.slice(callsBefore)).toContain(`trim ${tileCount(want.height)}`);
        expect(printed.printer.shownRows()).toBe(want.height);

        // The torn stub's mark is gone, so its old index past the end, and a bad index, change nothing.
        const settled = printed.surface.calls.length;
        expect(printed.printer.tearOffAt(points.length - 1)).toBe(false);
        expect(printed.printer.tearOffAt(points.length + 3)).toBe(false);
        expect(printed.printer.tearOffAt(-1)).toBe(false);
        expect(printed.surface.calls.length).toBe(settled);

        expect(printed.printer.tearOff()).toBe(true);
        expect(printed.surface.detachCount()).toBe(1);
      }),
      { numRuns: 100 },
    );
  });

  test("tearOffAt is false and changes nothing while a send waits", async () => {
    await fc.assert(
      fc.asyncProperty(arbStubDocument, async (document) => {
        const profile = webProfile({ width: 384 });
        const marks = marksOf(document, profile);
        let printerRef: ScreenPrinter | undefined;
        const during: boolean[] = [];
        const clock = createGatedClock({
          onStuck: () => {
            during.push(printerRef!.tearOffAt(0));
            void Promise.resolve().then(() => printerRef!.finishFeed());
          },
        });
        await printDocument({
          document,
          profile,
          clock,
          prepare: (printer) => {
            printerRef = printer;
            printer.setCutMarks(marks);
          },
        });
        expect(during).toEqual([false]);
      }),
      { numRuns: 50 },
    );
  });
});
