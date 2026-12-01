import { describe, expect, it } from "vitest";
import { createBitmap, fillRect } from "../../src/raster/bitmap.js";
import { escposDriver } from "../../src/raster/escpos.js";
import { MID_CUT } from "../../src/raster/escpos-encode.js";
import { pngDriver } from "../../src/raster/png.js";
import { parseEscpos } from "./escpos-parse.js";
import { device } from "./midcut.helpers.js";

const bitmap = createBitmap(384, 20);
fillRect(bitmap, 0, 0, 384, 3, true);
fillRect(bitmap, 10, 12, 50, 4, true);

const bytesOf = (result: ReturnType<typeof escposDriver.encode>) => {
  if (!result.ok) throw new Error(result.error.message);
  return result.outputs[0]!;
};

describe("Mid_Cut bytes (Requirement 4.4)", () => {
  it("MID_CUT is GS V 66 0", () => {
    expect(MID_CUT).toEqual([0x1d, 0x56, 0x42, 0x00]);
  });

  it("writes Bands, the Mid_Cut, Bands, then the end cut", () => {
    const bytes = bytesOf(escposDriver.encode({ receipts: [bitmap], cuts: [[8]] }, device("full", true)));
    const commands = parseEscpos(bytes);
    expect(commands.map((c) => (c.type === "cut" ? `cut ${c.mode}` : c.type))).toEqual(["init", "band", "cut 66", "band", "cut 0"]);
    const at = commands[2]!.offset;
    expect(Array.from(bytes.slice(at, at + 4))).toEqual([0x1d, 0x56, 0x42, 0x00]);
    const bands = commands.filter((c) => c.type === "band");
    expect(bands.map((b) => (b.type === "band" ? b.y : 0))).toEqual([8, 12]);
  });

  it("respects the Band row limit on each side of a Mid_Cut", () => {
    const commands = parseEscpos(bytesOf(escposDriver.encode({ receipts: [bitmap], cuts: [[7]] }, device("partial", true, 5))));
    const shape = commands.filter((c) => c.type !== "init").map((c) => (c.type === "band" ? c.y : c.type === "cut" ? `cut ${c.mode}` : c.type));
    expect(shape).toEqual([5, 2, "cut 66", 5, 5, 3, "cut 1"]);
  });

  it("writes no Mid_Cut for a row equal to the height, and the same bytes as no cuts", () => {
    const profile = device("full", true);
    const plain = bytesOf(escposDriver.encode({ receipts: [bitmap] }, profile));
    expect(bytesOf(escposDriver.encode({ receipts: [bitmap], cuts: [[20]] }, profile))).toEqual(plain);
  });

  it("the PNG driver gives the same PNG with and without cuts", () => {
    const profile = device("full", true);
    const a = pngDriver.encode({ receipts: [bitmap] }, profile);
    const b = pngDriver.encode({ receipts: [bitmap], cuts: [[8]] }, profile);
    expect(a.ok && b.ok).toBe(true);
    if (a.ok && b.ok) expect(b.outputs).toEqual(a.outputs);
  });
});
