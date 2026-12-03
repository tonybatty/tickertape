import { describe, expect, it } from "vitest";
import { ornament } from "../../src/components/ornament.js";
import { SHORT_ORNAMENT_DOTS } from "../../src/components/sizes.js";
import { describeComponent, TEST_WIDTHS } from "./describeComponent.js";
import { halloweenSkinData, pageOf, rowsOf } from "./helpers.js";

describeComponent(ornament);

const rowOf = (options: Record<string, unknown>, width: 384 | 512 | 576, skin = undefined as undefined | typeof halloweenSkinData) =>
  rowsOf(pageOf(ornament, options, width, skin));

describe("ornament examples (Requirements 13.2 to 13.4)", () => {
  it("is one Row high in every case", () => {
    for (const width of TEST_WIDTHS) {
      for (const options of [{}, { length: "full" }, { length: "short" }]) expect(rowOf(options, width)).toHaveLength(1);
    }
  });

  it("repeats the full motif floor(columns / 3) times, centred to within one cell, at 384 and 576 dots", () => {
    for (const [width, columns] of [[384, 32], [576, 48]] as const) {
      const row = rowOf({ length: "full" }, width)[0]!;
      const repeats = Math.floor(columns / 3);
      expect(row.trim()).toBe("~*~".repeat(repeats));
      const left = row.length - row.trimStart().length;
      const right = columns - left - repeats * 3;
      expect(Math.abs(left - right)).toBeLessThanOrEqual(1);
    }
  });

  it("is full by default", () => {
    expect(rowOf({}, 384)).toEqual(rowOf({ length: "full" }, 384));
  });

  it("makes a short ornament the same width at 384, 512 and 576 dots, no wider than SHORT_ORNAMENT_DOTS", () => {
    const widths = TEST_WIDTHS.map((width) => rowOf({ length: "short" }, width)[0]!.trim().length);
    expect(new Set(widths).size).toBe(1);
    expect(widths[0]! * 12).toBeLessThanOrEqual(SHORT_ORNAMENT_DOTS);
    expect(widths[0]).toBe(15);
  });

  it("uses the Halloween motif", () => {
    expect(rowOf({ length: "short" }, 384, halloweenSkinData)[0]!.trim()).toBe("/^\\".repeat(5));
  });

  // Spec fix-hello-ornament, Property 1.
  it("sets the Halloween full row as whole motifs, centred to within one cell, at every width", () => {
    for (const [width, columns] of [[384, 32], [512, 42], [576, 48]] as const) {
      const row = rowOf({ length: "full" }, width, halloweenSkinData)[0]!;
      const repeats = Math.floor(columns / 3);
      expect(row.trim()).toBe("/^\\".repeat(repeats));
      const left = row.length - row.trimStart().length;
      expect(Math.abs(left - (columns - left - repeats * 3))).toBeLessThanOrEqual(1);
    }
  });
});
