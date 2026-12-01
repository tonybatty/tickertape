import { describe, expect, it } from "vitest";
import type { AcceptedSkin } from "../../src/components/types.js";
import { cells, centreIndent, line, repeatTo, run } from "../../src/components/text.js";
import { everydaySkinData, halloweenSkinData } from "../../src/components/skins.js";

// The helpers read a skin only through its data, so a plain skin is cast for the test.
const loud = halloweenSkinData as AcceptedSkin;
const plain = everydaySkinData as AcceptedSkin;

describe("text helpers (Requirements 3.2, 3.3)", () => {
  it("run applies bold and sets a to z to upper case, leaving é, digits and punctuation", () => {
    expect(run("abc é 9 !", "title", loud)).toEqual({ text: "ABC é 9 !", bold: true });
    expect(run("abc", "body", loud)).toEqual({ text: "abc", bold: true });
    expect(run("abc", "body", plain)).toEqual({ text: "abc", bold: false });
  });

  it("run never changes the length of a text", () => {
    expect(cells(run("Straße é", "title", loud).text)).toBe(cells("Straße é"));
  });

  it("repeatTo gives exactly the asked cells", () => {
    for (const unit of ["-", "-*-", "/^\\", "ab"]) {
      for (const count of [0, 1, 2, 7, 32]) expect(cells(repeatTo(unit, count))).toBe(count);
    }
    expect(repeatTo("-*-", 7)).toBe("-*--*- ");
    expect(repeatTo("=", 4)).toBe("====");
  });

  it("centreIndent of 10 in 32 is 11, and of 40 in 32 is 0", () => {
    expect(centreIndent(10, 32)).toBe(11);
    expect(centreIndent(40, 32)).toBe(0);
  });

  it("cells counts code points", () => {
    expect(cells("abc")).toBe(3);
    expect(cells("\u2610\u2611")).toBe(2);
    expect(cells("\u{1F47B}")).toBe(1);
  });

  it("line leaves out a zero indent", () => {
    expect(line([{ text: "a", bold: false }])).toEqual({ name: "textLine", text: [{ text: "a", bold: false }] });
    expect(line([{ text: "a", bold: false }], 3)).toMatchObject({ indent: 3 });
  });
});
