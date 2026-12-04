// Feature: paper-page-finish, Property 1. The strip along the Print paper button grows with the percent sent.
import { describe, expect, it } from "vitest";
import { percentSent } from "../../src/ui/Machine.js";

describe("percentSent", () => {
  it("is the share of chunks accepted while sending", () => {
    expect(percentSent({ kind: "sending", accepted: 1, total: 4 }, false)).toBe(25);
    expect(percentSent({ kind: "sending", accepted: 4, total: 4 }, false)).toBe(100);
  });
  it("is full while the button holds after the cut, and empty otherwise", () => {
    expect(percentSent({ kind: "done" }, true)).toBe(100);
    expect(percentSent({ kind: "idle" }, false)).toBe(0);
    expect(percentSent({ kind: "drawing" }, false)).toBe(0);
  });
});
