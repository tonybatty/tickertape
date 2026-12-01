import fc from "fast-check";
import { expect, test } from "vitest";
import { encodeEscpos, tearLineBitmap, TEAR_LINE_ROWS } from "../../src/raster/escpos-encode.js";
import { escposJobArbitrary, normalizeDevice } from "./escpos.helpers.js";
import { parseEscpos } from "./escpos-parse.js";

// Feature: raster-encoding, Property 14: Exactly one cut per receipt
test("Property 14: full and partial give one cut per Receipt, of the right kind", () => {
  fc.assert(
    fc.property(escposJobArbitrary(5, 60), fc.constantFrom("full" as const, "partial" as const), ({ device, job }, cutter) => {
      const profile = normalizeDevice({ ...device, cutter });
      const result = encodeEscpos(job, profile);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const commands = parseEscpos(result.outputs[0]!, profile.escpos.drawerOff);
      const cuts = commands.filter((c) => c.type === "cut");
      expect(cuts.length).toBe(job.receipts.length);
      for (const cut of cuts) if (cut.type === "cut") expect(cut.mode).toBe(cutter === "full" ? 0 : 1);
      expect(commands.filter((c) => c.type === "feed").length).toBe(0);
      // Each cut comes straight after the Receipt's last Band.
      const types = commands.map((c) => c.type).filter((t) => t !== "init" && t !== "drawer");
      expect(types[types.length - 1]).toBe("cut");
      types.forEach((type, i) => {
        if (type === "cut" && i + 1 < types.length) expect(types[i + 1]).toBe("band");
      });
    }),
    { numRuns: 100 },
  );
});

test("Property 14: with no cutter there is no cut, one Tear_Line per Receipt and feeds that add up", () => {
  fc.assert(
    fc.property(escposJobArbitrary(5, 60), ({ device, job }) => {
      const profile = normalizeDevice({ ...device, cutter: "none" });
      const result = encodeEscpos(job, profile);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const commands = parseEscpos(result.outputs[0]!, profile.escpos.drawerOff);
      expect(commands.filter((c) => c.type === "cut").length).toBe(0);

      const feeds = commands.filter((c) => c.type === "feed");
      for (const feed of feeds) if (feed.type === "feed") expect(feed.n).toBeGreaterThanOrEqual(1);
      const total = feeds.reduce((sum, c) => sum + (c.type === "feed" ? c.n : 0), 0);
      expect(total).toBe(job.receipts.length * Math.round(profile.escpos.tearFeedMm * profile.printer.dotsPerMm));

      // The Tear_Line rows come right before each feed run: the last 8 rows of each Receipt's bands.
      const tear = tearLineBitmap(profile.printer.printHeadWidth);
      const stride = profile.printer.printHeadWidth / 8;
      let rows: number[][] = [];
      let current: number[][] = [];
      for (const command of commands) {
        if (command.type === "band") {
          for (let r = 0; r < command.y; r++) current.push([...command.data.slice(r * stride, (r + 1) * stride)]);
        } else if (command.type === "feed" && current.length > 0) {
          rows = current.slice(-TEAR_LINE_ROWS);
          expect(rows.flat()).toEqual([...tear.data]);
          current = [];
        }
      }
      expect(current.length).toBe(0);
    }),
    { numRuns: 100 },
  );
});

test("Property 14: a cut Part in the middle of a Page does not add a cut command", () => {
  // The Bitmap is the same dots, however many cut rows the Page had, so the driver sees only the Bitmap.
  fc.assert(
    fc.property(escposJobArbitrary(1, 60), ({ device, job }) => {
      const profile = normalizeDevice({ ...device, cutter: "full" });
      const result = encodeEscpos(job, profile);
      expect(result.ok && parseEscpos(result.outputs[0]!, profile.escpos.drawerOff).filter((c) => c.type === "cut").length).toBe(1);
    }),
    { numRuns: 100 },
  );
});
