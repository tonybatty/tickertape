import fc from "fast-check";
import { expect, test } from "vitest";
import { bandRowsFor, encodeEscpos } from "../../src/raster/escpos-encode.js";
import { escposJobArbitrary, normalizeDevice } from "./escpos.helpers.js";
import { parseEscpos } from "./escpos-parse.js";

// Feature: raster-encoding, Property 13: Every band header matches its payload
test("Property 13: every band header matches its payload and the bands add up to the Bitmap", () => {
  fc.assert(
    fc.property(escposJobArbitrary(3, 200), ({ device, job }) => {
      const profile = normalizeDevice(device);
      const result = encodeEscpos(job, profile);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const limit = Math.min(profile.escpos.bandRows, profile.printer.bandLimit);
      expect(bandRowsFor(profile)).toBe(Math.max(1, Math.floor(limit)));

      const commands = parseEscpos(result.outputs[0]!, profile.escpos.drawerOff);
      const bands = commands.filter((c) => c.type === "band");
      for (const band of bands) {
        if (band.type !== "band") continue;
        expect(band.m).toBe(0);
        expect(band.x).toBe(profile.printer.printHeadWidth / 8);
        expect(band.y).toBeGreaterThanOrEqual(1);
        expect(band.y).toBeLessThanOrEqual(bandRowsFor(profile));
        expect(band.dataLength).toBe(band.x * band.y);
        expect(band.data.length).toBe(band.x * band.y);
      }

      // Walk the commands in order: bands of one Receipt, then its ending.
      let index = 0;
      let rows = 0;
      let rowsOfReceipt: number[] = [];
      const receipts: number[][] = [];
      for (const command of commands) {
        if (command.type === "band") {
          rowsOfReceipt.push(command.y);
          rows += command.y;
        } else if (command.type === "cut" || (command.type === "feed" && rowsOfReceipt.length > 0)) {
          // In tear mode the last Band rows are the Tear_Line; the feed ends the Receipt.
          receipts.push(rowsOfReceipt);
          rowsOfReceipt = [];
          index++;
        }
      }
      void rows;
      if (profile.cutter !== "none") {
        expect(receipts.length).toBe(job.receipts.length);
        receipts.forEach((list, i) => {
          expect(list.reduce((a, b) => a + b, 0)).toBe(job.receipts[i]!.height);
          list.slice(0, -1).forEach((r) => expect(r).toBe(bandRowsFor(profile)));
        });
      }
      expect(index).toBeGreaterThan(0);
    }),
    { numRuns: 100 },
  );
});

test("Property 13: the band data is the Bitmap's rows in order", () => {
  fc.assert(
    fc.property(escposJobArbitrary(3, 200), ({ device, job }) => {
      const profile = normalizeDevice({ ...device, cutter: "full" });
      const result = encodeEscpos(job, profile);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const bands = parseEscpos(result.outputs[0]!, profile.escpos.drawerOff).filter((c) => c.type === "band");
      const joined = Uint8Array.from(bands.flatMap((b) => (b.type === "band" ? [...b.data] : [])));
      expect(joined).toEqual(Uint8Array.from(job.receipts.flatMap((r) => [...r.data])));
    }),
    { numRuns: 100 },
  );
});
