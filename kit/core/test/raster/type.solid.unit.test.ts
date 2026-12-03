import { describe, expect, it } from "vitest";
import {
  MIN_CAP_DOTS,
  SMALL_TYPE_COVERAGE,
  SMALL_TYPE_EM,
  TYPE_FACES,
  createBitmap,
  drawType,
  effectiveSize,
  measureType,
  typeBitmap,
  type TypeFaceId,
} from "../../src/index.js";

// Feature: real-paper, Properties 6 to 8. Text is one bit from one threshold, and no capital is under 9 dots.

const dotsOf = (face: TypeFaceId, text: string, size: number, coverage?: number) => {
  const made = typeBitmap(face, text, coverage === undefined ? { size } : { size, coverage });
  if (!made.ok) throw new Error(made.error.message);
  return made.bitmap;
};

describe("text is solid", () => {
  it("Property 6: every dot is 0 or 1 and a second draw gives the same dots", () => {
    for (const face of TYPE_FACES) {
      const a = dotsOf(face, "Riddle me this, Hh", 15);
      const b = dotsOf(face, "Riddle me this, Hh", 15);
      expect([...a.data]).toEqual([...b.data]);
      expect(a.data).toBeInstanceOf(Uint8Array);
    }
  });

  it("Property 6: a small text bitmap equals the same text drawn at the small-type threshold, so there is one threshold and no dither", () => {
    const text = "Credit line, in italic";
    expect([...dotsOf("serif-italic", text, 15).data]).toEqual([...dotsOf("serif-italic", text, 15, SMALL_TYPE_COVERAGE).data]);
    expect([...dotsOf("serif", text, 40).data]).toEqual([...dotsOf("serif", text, 40, 0.5).data]);
  });

  it("Property 7: small type has at least as much ink as the old 0.5 threshold, so hairlines do not drop out", () => {
    const ink = (b: { data: Uint8Array }) => b.data.reduce((sum, byte) => sum + byte.toString(2).replace(/0/g, "").length, 0);
    const small = dotsOf("serif-italic", "weather: a little rain", 15);
    const old = dotsOf("serif-italic", "weather: a little rain", 15, 0.5);
    expect(ink(small)).toBeGreaterThan(ink(old));
    expect(SMALL_TYPE_EM).toBeGreaterThan(15);
  });
});

describe("small type is 9 dots tall", () => {
  it("Property 8: every face at every size from 1 up has capitals of 9 dots or more, plain or small capitals", () => {
    for (const face of TYPE_FACES) {
      for (const smallCaps of [false, true]) {
        for (let size = 1; size <= 30; size++) {
          const measured = measureType(face, "H", { size, smallCaps });
          expect(measured.ok && measured.above, `${face} ${size} ${smallCaps}`).toBeGreaterThanOrEqual(MIN_CAP_DOTS);
        }
      }
    }
  });

  it("Property 8: a size that is tall enough is not changed, and a small one is raised to the least size", () => {
    expect(effectiveSize("serif", 20)).toBe(20);
    expect(effectiveSize("serif", 12, true)).toBe(17);
    expect(effectiveSize("serif", 5)).toBe(14);
  });

  it("Property 8: measuring and drawing agree on the raised size", () => {
    const measured = measureType("serif", "ONE PENNY", { size: 12, smallCaps: true });
    const target = createBitmap(200, 40);
    const drawn = drawType(target, "serif", 0, 30, "ONE PENNY", { size: 12, smallCaps: true });
    expect(measured.ok && drawn.ok && drawn.width).toBe(measured.ok && measured.width);
  });
});
