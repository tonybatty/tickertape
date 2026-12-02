import { describe, expect, it } from "vitest";
import { fitsFor } from "../../src/receipt/fits.js";
import { SECTIONS_BUILT, SECTION_ORDER } from "../../src/receipt/sections.js";
import type { SectionId } from "../../src/receipt/types.js";
import { WORDS } from "../../src/receipt/words.js";

describe("fitsFor", () => {
  it("gives each state and reason, in paper order, for built Sections only", () => {
    const ids: SectionId[] = ["masthead", "sky", "storyStub", "todos"];
    const fits = fitsFor(ids, new Map([["note", WORDS.nothingTyped]]), [{ kind: "removed", index: 1 }], new Map([["storyStub", WORDS.noQr]]));
    expect(fits.map((f) => f.part)).toEqual(SECTION_ORDER.filter((id) => SECTIONS_BUILT.includes(id)));
    expect(fits.find((f) => f.part === "note")).toEqual({ part: "note", state: "left-out", reason: WORDS.nothingTyped });
    expect(fits.find((f) => f.part === "sky")).toEqual({ part: "sky", state: "left-out", reason: WORDS.overBudget });
    expect(fits.find((f) => f.part === "storyStub")).toEqual({ part: "storyStub", state: "full", reason: WORDS.noQr });
    expect(fits.find((f) => f.part === "masthead")).toEqual({ part: "masthead", state: "full", reason: null });
    expect(fitsFor(["masthead"], new Map(), [{ kind: "variant", index: 0, use: 1 }])[0]).toEqual({
      part: "masthead",
      state: "shortened",
      reason: WORDS.yesterdayLeftOut,
    });
    for (const f of fits) expect(SECTIONS_BUILT).toContain(f.part);
  });
});
