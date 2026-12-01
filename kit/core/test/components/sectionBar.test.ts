import { describe, expect, it } from "vitest";
import { sectionBar } from "../../src/components/sectionBar.js";
import { describeComponent } from "./describeComponent.js";
import { pageOf, readingTextOf, rowsOf } from "./helpers.js";

describeComponent(sectionBar);

describe("sectionBar examples (Requirements 9.2, 9.3)", () => {
  const title = "Tonight on the shelf: stories for a long and quiet evening in";

  it("wraps a 60 character title at 384 dots and keeps every word", () => {
    const long = title.slice(0, 60);
    expect(Array.from(long)).toHaveLength(60);
    const page = pageOf(sectionBar, { title: long }, 384);
    expect(rowsOf(page).length).toBeGreaterThan(2);
    expect(readingTextOf(page)).toContain(long.replace(/\s/g, "").toLowerCase());
  });

  it("makes the rule row exactly the columns wide, at 384 and 576 dots", () => {
    for (const [width, columns] of [[384, 32], [576, 48]] as const) {
      const rows = rowsOf(pageOf(sectionBar, { title: "Short" }, width));
      expect(rows).toHaveLength(2);
      expect(rows[1]).toBe("-".repeat(columns));
    }
  });
});
