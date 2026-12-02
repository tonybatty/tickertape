import { describe, expect, it } from "vitest";
import { dropCap } from "../../src/components/dropCap.js";
import { describeComponent } from "./describeComponent.js";
import { halloweenSkinData, pageOf, rowsOf, textItems } from "./helpers.js";

describeComponent(dropCap);

const rowsFor = (text: string, width: 384 | 576 = 384) => rowsOf(pageOf(dropCap, { text }, width));

describe("dropCap examples (Requirements 17.2 to 17.4)", () => {
  it("puts O in the cap cell and the rest after it", () => {
    const rows = rowsFor("Once upon a time");
    expect(rows[0]!.startsWith("O")).toBe(true);
    expect(rows[0]!.slice(1).trimEnd()).toBe("nce upon a time");
  });

  it("keeps an opening quotation mark in the first column, in the body Role, in front of a title Role letter", () => {
    const page = pageOf(dropCap, { text: '"Once upon a time' }, 384);
    expect(rowsOf(page)[0]!.startsWith('"Once')).toBe(true);
    const items = textItems(page);
    const cap = items.find((item) => item.text === "O");
    const quote = items.find((item) => item.text === '"');
    expect(cap?.bold).toBe(true);
    expect(quote?.bold).toBe(false);
    expect(quote!.x).toBeLessThan(cap!.x);
    expect(items.filter((item) => item.bold).map((item) => item.text)).toEqual(["O"]);
  });

  it("sets a curly quotation mark the same way", () => {
    expect(rowsFor("\u201CThe lamp").at(0)!.startsWith("\u201CThe lamp")).toBe(true);
  });

  it("prints text that starts with a digit, a long run of punctuation, or no letter as plain text with no cap", () => {
    for (const text of ["1999 was a year", "...... Once", "12 34", "....Once upon", "!!!"]) {
      const page = pageOf(dropCap, { text });
      expect(rowsOf(page)[0]!.trimEnd(), text).toBe(text);
      expect(textItems(page).some((item) => item.bold), text).toBe(false);
    }
  });

  it("leaves the first column empty on the lines after the first", () => {
    const rows = rowsFor("Once upon a time there was a lantern that nobody ever wanted to put out at all");
    expect(rows.length).toBeGreaterThan(1);
    for (const row of rows.slice(1)) expect(row.slice(0, 1)).toBe(" ");
  });

  it("sets the cap in upper case in the Halloween skin and still prints the text", () => {
    const page = pageOf(dropCap, { text: "once upon a time" }, 384, halloweenSkinData);
    expect(rowsOf(page)[0]!.startsWith("O")).toBe(true);
    expect(rowsOf(page)[0]).toContain("Once upon a time".slice(1).toLowerCase());
  });
});
