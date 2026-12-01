import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/components/context.js";
import { validateProfile } from "../../src/layout/profile.js";
import { PROFILE_58MM, PROFILE_80MM } from "../../src/raster/profile.js";

describe("contextFor (Requirements 1.3, 1.4, 1.6)", () => {
  it("gives 32 columns and 384 dots for the 58 mm profile", () => {
    const result = contextFor(PROFILE_58MM.printer);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.context.columns).toBe(32);
      expect(result.context.contentWidth).toBe(384);
      expect(result.context.cellWidth).toBe(12);
      expect(result.context.lineHeight).toBe(24);
      expect(result.context.dotsPerMm).toBe(8);
    }
  });

  it("gives 48 columns and 576 dots for the 80 mm profile", () => {
    const result = contextFor(PROFILE_80MM.printer);
    expect(result.ok && result.context.columns).toBe(48);
    expect(result.ok && result.context.contentWidth).toBe(576);
  });

  it("uses the content width when the profile has one", () => {
    const result = contextFor({ ...PROFILE_80MM.printer, contentWidth: 300 });
    expect(result.ok && result.context.columns).toBe(25);
    expect(result.ok && result.context.contentWidth).toBe(300);
  });

  it("returns the failure of validateProfile, with the field, for a bad paper width", () => {
    const bad = { ...PROFILE_58MM.printer, paperWidth: 400 };
    const expected = validateProfile(bad);
    const result = contextFor(bad);
    expect(result.ok).toBe(false);
    expect(result).toEqual(expected);
    if (!result.ok) expect(result.field).toBe("paperWidth");
  });

  it("leaves the input profile unchanged", () => {
    const profile = { ...PROFILE_58MM.printer };
    const clone = structuredClone({ ...profile, font: { ...profile.font, characters: [...profile.font.characters] } });
    contextFor(profile);
    expect({ ...profile, font: { ...profile.font, characters: [...profile.font.characters] } }).toEqual(clone);
    expect(profile.contentWidth).toBeUndefined();
  });
});
