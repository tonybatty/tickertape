import fc from "fast-check";
import { expect, test } from "vitest";
import { createBitmap } from "../../src/raster/bitmap.js";
import { encodeEscpos } from "../../src/raster/escpos-encode.js";
import { escposJobArbitrary, normalizeDevice, escposProfileArbitrary } from "./escpos.helpers.js";
import { parseEscpos } from "./escpos-parse.js";

// Feature: raster-encoding, Property 15: Job structure
test("Property 15: the output starts with ESC @, has one init, the drawer bytes once after it, and no ESC p command", () => {
  fc.assert(
    fc.property(escposJobArbitrary(5, 40), ({ device, job }) => {
      const profile = normalizeDevice(device);
      const result = encodeEscpos(job, profile);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const bytes = result.outputs[0]!;
      expect([bytes[0], bytes[1]]).toEqual([0x1b, 0x40]);

      const commands = parseEscpos(bytes, profile.escpos.drawerOff);
      expect(commands.filter((c) => c.type === "init").length).toBe(1);
      const drawers = commands.filter((c) => c.type === "drawer");
      expect(drawers.length).toBe(profile.escpos.drawerOff.length > 0 ? 1 : 0);
      if (drawers.length === 1) {
        expect(drawers[0]!.offset).toBe(2);
        expect(commands[1]!.type).toBe("drawer");
        expect(Array.from(bytes.slice(2, 2 + profile.escpos.drawerOff.length))).toEqual([...profile.escpos.drawerOff]);
      }
      // No command in the output is ESC p. The drawer bytes come from the profile as they are.
      for (const command of commands) {
        if (command.type === "drawer") continue;
        expect(bytes[command.offset] === 0x1b && bytes[command.offset + 1] === 0x70).toBe(false);
      }
      // The first command after init and drawer is a Band: nothing sits between the setup and the picture.
      expect(commands[drawers.length + 1]!.type).toBe("band");
    }),
    { numRuns: 100 },
  );
});

test("Property 15: raster data that looks like ESC p is not a command", () => {
  fc.assert(
    fc.property(escposProfileArbitrary, (device) => {
      const profile = normalizeDevice({ ...device, cutter: "full" });
      const bitmap = createBitmap(profile.printer.printHeadWidth, 3);
      bitmap.data.fill(0x1b);
      for (let i = 1; i < bitmap.data.length; i += 2) bitmap.data[i] = 0x70;
      const result = encodeEscpos({ receipts: [bitmap] }, profile);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const commands = parseEscpos(result.outputs[0]!, profile.escpos.drawerOff);
      expect(commands.some((c) => c.type !== "init" && c.type !== "drawer" && c.type !== "band" && c.type !== "cut")).toBe(false);
    }),
    { numRuns: 100 },
  );
});

test("Property 15: receipts appear in input order", () => {
  fc.assert(
    fc.property(escposJobArbitrary(4, 30), ({ device, job }) => {
      const profile = normalizeDevice({ ...device, cutter: "full" });
      const result = encodeEscpos(job, profile);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const commands = parseEscpos(result.outputs[0]!, profile.escpos.drawerOff);
      const perReceipt: Uint8Array[] = [];
      let current: number[] = [];
      for (const command of commands) {
        if (command.type === "band") current.push(...command.data);
        if (command.type === "cut") {
          perReceipt.push(Uint8Array.from(current));
          current = [];
        }
      }
      expect(perReceipt).toEqual(job.receipts.map((r) => r.data));
    }),
    { numRuns: 100 },
  );
});
