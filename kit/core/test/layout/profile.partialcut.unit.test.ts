import { describe, expect, it } from "vitest";
import { validateProfile } from "../../src/layout/profile.js";
import type { PrinterProfile } from "../../src/layout/types.js";
import { profileOf } from "./layout.helpers.js";

const withFlag = (value: unknown): PrinterProfile => ({ ...profileOf(384), partialCut: value as boolean });

describe("partialCut in the printer profile (Requirements 3.1, 3.2)", () => {
  it("defaults to false when absent", () => {
    const checked = validateProfile(profileOf(384));
    expect(checked.ok && checked.profile.partialCut).toBe(false);
  });

  it("keeps true and false", () => {
    for (const value of [true, false]) {
      const checked = validateProfile(withFlag(value));
      expect(checked.ok && checked.profile.partialCut).toBe(value);
    }
  });

  it("fails with field partialCut when it is not a boolean", () => {
    for (const value of ["yes", 1, null]) {
      const checked = validateProfile(withFlag(value));
      expect(checked.ok).toBe(false);
      if (!checked.ok) expect(checked.field).toBe("partialCut");
    }
  });
});
