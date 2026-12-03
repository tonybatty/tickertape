import { describe, expect, it } from "vitest";
import { showPaper } from "../../src/ui/Machine.js";

// Validates: fix-print-shows-paper, expected behaviour 1 and 2.
const fakes = (top: number, bottom: number, reduced: boolean) => {
  const calls: unknown[] = [];
  const paper = { getBoundingClientRect: () => ({ top, bottom }), scrollIntoView: (o: unknown) => calls.push(o) };
  return {
    calls,
    doc: { querySelector: () => paper } as unknown as Document,
    win: { innerHeight: 800, matchMedia: () => ({ matches: reduced }) } as unknown as Window,
  };
};

describe("showPaper", () => {
  it("takes a phone visitor to the paper below the form", () => {
    const f = fakes(790, 2000, false);
    showPaper(f.doc, f.win);
    expect(f.calls).toEqual([{ behavior: "smooth", block: "start" }]);
  });

  it("jumps instead of gliding for reduced motion", () => {
    const f = fakes(1500, 2700, true);
    showPaper(f.doc, f.win);
    expect(f.calls).toEqual([{ behavior: "auto", block: "start" }]);
  });

  it("leaves the page where it is when the paper is already in the upper half", () => {
    const f = fakes(120, 900, false);
    showPaper(f.doc, f.win);
    expect(f.calls).toEqual([]);
  });

  it("does nothing when there is no paper on the page", () => {
    expect(() => showPaper({ querySelector: () => null } as unknown as Document, { innerHeight: 800, matchMedia: () => ({ matches: false }) } as unknown as Window)).not.toThrow();
  });
});
