import { describe, expect, it } from "vitest";
import { createBitmap, setDot } from "../../src/raster/bitmap.js";
import { decodeEscpos } from "../../src/raster/escpos-decode.js";
import { encodeEscpos } from "../../src/raster/escpos-encode.js";
import { PROFILE_58MM, PROFILE_80MM, type DeviceProfile } from "../../src/raster/profile.js";
import { normalizeDevice } from "./escpos.helpers.js";

// Feature: real-paper, Properties 1 to 5. The exact bytes of the head and the tail of a job.

const real = (base: DeviceProfile, cutter: "full" | "partial" | "none", escpos: object | undefined): DeviceProfile => ({
  ...base,
  name: "real",
  driver: "escpos-raster",
  cutter,
  ...(escpos === undefined ? {} : { escpos }),
});
const MARGINS = { headFeedMm: 5, tailFeedMm: 20 };

const receipt = (width: number) => {
  const b = createBitmap(width, 3);
  setDot(b, 0, 0, true);
  setDot(b, width - 1, 2, true);
  return b;
};

describe.each([
  ["58 mm", PROFILE_58MM, 384],
  ["80 mm", PROFILE_80MM, 576],
])("%s paper", (_name, base, width) => {
  const bytesOf = (cutter: "full" | "partial" | "none", escpos: object | undefined, count = 1) => {
    const profile = normalizeDevice(real(base, cutter, escpos));
    const encoded = encodeEscpos({ receipts: Array.from({ length: count }, () => receipt(width)) }, profile);
    if (!encoded.ok) throw new Error(encoded.error.message);
    return { bytes: encoded.outputs[0]!, profile };
  };
  const band = (stride: number) => [0x1d, 0x76, 0x30, 0x00, stride, 0, 3, 0];

  it("Property 1: the head is ESC J 40 then the first Band", () => {
    const { bytes } = bytesOf("full", MARGINS);
    expect([...bytes.slice(0, 5)]).toEqual([0x1b, 0x40, 0x1b, 0x4a, 40]);
    expect([...bytes.slice(5, 13)]).toEqual(band(width / 8));
  });

  it("Property 2: the tail is ESC J 160 then GS V 0, and the cut is the last byte", () => {
    const { bytes } = bytesOf("full", MARGINS);
    expect([...bytes.slice(-6)]).toEqual([0x1b, 0x4a, 160, 0x1d, 0x56, 0x00]);
    const partial = bytesOf("partial", MARGINS).bytes;
    expect([...partial.slice(-6)]).toEqual([0x1b, 0x4a, 160, 0x1d, 0x56, 0x01]);
  });

  it("Property 2: every receipt of a job of two has its own head and tail", () => {
    const { bytes } = bytesOf("full", MARGINS, 2);
    const text = [...bytes].join(",");
    const tail = "27,74,160,29,86,0";
    expect(text.split(tail).length - 1).toBe(2);
    expect(text.split("27,74,40,29,118,48").length - 1).toBe(2);
  });

  it("Property 3: a profile without the fields writes the bytes it wrote before", () => {
    const { bytes } = bytesOf("full", undefined);
    expect([...bytes.slice(0, 2)]).toEqual([0x1b, 0x40]);
    expect([...bytes.slice(2, 10)]).toEqual(band(width / 8));
    expect([...bytes.slice(-3)]).toEqual([0x1d, 0x56, 0x00]);
    expect(bytes.length).toBe(2 + 8 + 3 * (width / 8) + 3);
  });

  it("Property 2: a feed over 255 dots is split, and the feeds add up", () => {
    const { bytes } = bytesOf("full", { tailFeedMm: 40 });
    // 320 dots: ESC J 255 then ESC J 65.
    expect([...bytes.slice(-9)]).toEqual([0x1b, 0x4a, 255, 0x1b, 0x4a, 65, 0x1d, 0x56, 0x00]);
  });

  it("Property 5: with no cutter the tail feed is not added to the tear feed", () => {
    const withFields = bytesOf("none", { ...MARGINS, tearFeedMm: 10 }).bytes;
    const without = bytesOf("none", { tearFeedMm: 10 }).bytes;
    expect(withFields.length - without.length).toBe(3); // the head feed only
    expect([...withFields.slice(-3)]).toEqual([...without.slice(-3)]);
  });

  it("Property 4: decoding gives the same Bitmap, a 40 dot head and a 160 dot tail", () => {
    const { bytes, profile } = bytesOf("full", MARGINS);
    const decoded = decodeEscpos(bytes, profile);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.receipts).toHaveLength(1);
    const one = decoded.receipts[0]!;
    expect(one.bitmap).toEqual(receipt(width));
    expect(one.ended).toBe("cut");
    expect(one.headFeedDots).toBe(40);
    expect(one.feedDots).toBe(160);
  });
});
