import { describe, expect, it } from "vitest";
import { bodyFont } from "../../src/raster/fonts/faces.js";
import { PROFILE_58MM, PROFILE_80MM, validateDeviceProfile } from "../../src/raster/profile.js";

describe("preset profiles (Requirement 8.6)", () => {
  for (const [name, profile, width] of [
    ["PROFILE_58MM", PROFILE_58MM, 384],
    ["PROFILE_80MM", PROFILE_80MM, 576],
  ] as const) {
    it(`${name} validates and has the documented values`, () => {
      const result = validateDeviceProfile(profile);
      expect(result.ok).toBe(true);
      expect(profile.printer.paperWidth).toBe(width);
      expect(profile.printer.printHeadWidth).toBe(width);
      expect(profile.printer.font).toBe(bodyFont);
      expect(profile.printer.dotsPerMm).toBe(8);
      expect(profile.cutter).toBe("full");
      expect(profile.driver).toBe("png");
    });

    it(`${name} is plain data apart from the font's character set`, () => {
      const { font, ...printer } = profile.printer;
      const copy = JSON.parse(JSON.stringify({ ...profile, printer }));
      expect(copy).toEqual({ ...profile, printer });
      expect(font.cellWidth).toBe(12);
    });
  }

  it("a transport is only a name", () => {
    const result = validateDeviceProfile({ ...PROFILE_58MM, transport: "usb" });
    expect(result.ok && result.profile.transport).toBe("usb");
  });
});
