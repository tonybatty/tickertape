import { describe, expect, it } from "vitest";
import { createBitmap, setDot } from "../../src/raster/bitmap.js";
import { encodeEscpos, tearLineBitmap } from "../../src/raster/escpos-encode.js";
import { PROFILE_58MM } from "../../src/raster/profile.js";
import { normalizeDevice } from "./escpos.helpers.js";
import { parseEscpos } from "./escpos-parse.js";

const tiny = (cutter: "full" | "partial" | "none", extra: object = {}) =>
  normalizeDevice({
    name: "tiny",
    driver: "escpos-raster",
    cutter,
    printer: { ...PROFILE_58MM.printer, paperWidth: 384, printHeadWidth: 384 },
    ...extra,
  });

describe("byte-exact output", () => {
  const profile = (cutter: "full" | "partial" | "none") =>
    normalizeDevice({
      name: "t",
      driver: "escpos-raster",
      cutter,
      escpos: { tearFeedMm: 1 },
      printer: { ...PROFILE_58MM.printer, dotsPerMm: 8, cutterMm: 5 },
    });

  // A 384 dot head is 48 bytes a row. Two rows: the first dot of row 0 and the last dot of row 1 are ink.
  const bitmap = () => {
    const b = createBitmap(384, 2);
    setDot(b, 0, 0, true);
    setDot(b, 383, 1, true);
    return b;
  };
  const expectedRows = () => {
    const rows = new Array<number>(96).fill(0);
    rows[0] = 0x80;
    rows[95] = 0x01;
    return rows;
  };
  const header = [0x1d, 0x76, 0x30, 0x00, 48, 0, 2, 0];

  it("full cut", () => {
    const result = encodeEscpos({ receipts: [bitmap()] }, profile("full"));
    expect(result.ok && Array.from(result.outputs[0]!)).toEqual([0x1b, 0x40, ...header, ...expectedRows(), 0x1d, 0x56, 0x00]);
  });

  it("partial cut", () => {
    const result = encodeEscpos({ receipts: [bitmap()] }, profile("partial"));
    expect(result.ok && Array.from(result.outputs[0]!)).toEqual([0x1b, 0x40, ...header, ...expectedRows(), 0x1d, 0x56, 0x01]);
  });

  it("no cutter: a Tear_Line Band, then a feed of 8 dots", () => {
    const result = encodeEscpos({ receipts: [bitmap()] }, profile("none"));
    const tear = tearLineBitmap(384);
    expect(result.ok && Array.from(result.outputs[0]!)).toEqual([
      0x1b, 0x40, ...header, ...expectedRows(), 0x1d, 0x76, 0x30, 0x00, 48, 0, 8, 0, ...tear.data, 0x1b, 0x4a, 8,
    ]);
  });

  it("the drawer bytes sit between ESC @ and the first Band", () => {
    const withDrawer = tiny("full", { escpos: { drawerOff: [0x1b, 0x3d, 0x01] } });
    const result = encodeEscpos({ receipts: [bitmap()] }, withDrawer);
    expect(result.ok && Array.from(result.outputs[0]!.slice(0, 7))).toEqual([0x1b, 0x40, 0x1b, 0x3d, 0x01, 0x1d, 0x76]);
  });
});

describe("bands", () => {
  it("splits a 600 row Bitmap at 255 into 255, 255 and 90 rows", () => {
    const result = encodeEscpos({ receipts: [createBitmap(384, 600)] }, tiny("full"));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const bands = parseEscpos(result.outputs[0]!).filter((c) => c.type === "band");
    expect(bands.map((b) => (b.type === "band" ? b.y : 0))).toEqual([255, 255, 90]);
  });

  it("respects a lower bandLimit from the printer", () => {
    const device = normalizeDevice({
      name: "t",
      driver: "escpos-raster",
      cutter: "full",
      printer: { ...PROFILE_58MM.printer, bandLimit: 100 },
    });
    const result = encodeEscpos({ receipts: [createBitmap(384, 250)] }, device);
    const bands = result.ok ? parseEscpos(result.outputs[0]!).filter((c) => c.type === "band") : [];
    expect(bands.map((b) => (b.type === "band" ? b.y : 0))).toEqual([100, 100, 50]);
  });

  it("splits a feed of more than 255 dots into several ESC J commands", () => {
    const device = normalizeDevice({
      name: "t",
      driver: "escpos-raster",
      cutter: "none",
      escpos: { tearFeedMm: 40 },
      printer: PROFILE_58MM.printer,
    });
    const result = encodeEscpos({ receipts: [createBitmap(384, 4)] }, device);
    const feeds = result.ok ? parseEscpos(result.outputs[0]!).filter((c) => c.type === "feed") : [];
    expect(feeds.map((f) => (f.type === "feed" ? f.n : 0))).toEqual([255, 65]);
  });
});
