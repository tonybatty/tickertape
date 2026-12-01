import { describe, expect, it } from "vitest";
import { PROFILE_58MM, PROFILE_80MM, validateDeviceProfile, type DeviceProfile } from "../../src/raster/profile.js";

const base: DeviceProfile = { ...PROFILE_58MM, driver: "escpos-raster" };

function normalised(profile: DeviceProfile) {
  const result = validateDeviceProfile(profile);
  if (!result.ok) throw new Error(result.error.message);
  return result.profile;
}

describe("partialCut in the device profile (Requirements 3.3, 3.4, 3.5)", () => {
  it("refuses partialCut with no cutter, naming printer.partialCut", () => {
    const result = validateDeviceProfile({ ...base, cutter: "none", printer: { ...base.printer, partialCut: true } });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("invalid-device-profile");
      expect(result.error.field).toBe("printer.partialCut");
      expect(result.error.message).toContain('Set cutter to "partial" or "full", or remove partialCut.');
    }
  });

  it("normalises a partial cutter with no flag to true", () => {
    expect(normalised({ ...base, cutter: "partial" }).printer.partialCut).toBe(true);
  });

  it("keeps an explicit false on a partial cutter", () => {
    expect(normalised({ ...base, cutter: "partial", printer: { ...base.printer, partialCut: false } }).printer.partialCut).toBe(false);
  });

  it("gives false for a full cutter with no flag, and for the two presets", () => {
    expect(normalised({ ...base, cutter: "full" }).printer.partialCut).toBe(false);
    expect(normalised(PROFILE_58MM).printer.partialCut).toBe(false);
    expect(normalised(PROFILE_80MM).printer.partialCut).toBe(false);
  });

  it("refuses a flag that is not a boolean, naming printer.partialCut", () => {
    const result = validateDeviceProfile({ ...base, printer: { ...base.printer, partialCut: "yes" as unknown as boolean } });
    expect(!result.ok && result.error.field).toBe("printer.partialCut");
  });
});
