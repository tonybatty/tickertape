import { describe, expect, it } from "vitest";
import * as core from "../../src/index.js";
import type { Bitmap, DeviceProfile, Driver, Job, RasterError, TextStyle } from "../../src/index.js";

describe("public exports (Requirement 17.3)", () => {
  it("exports the raster functions, Drivers, fonts and presets", () => {
    for (const name of [
      "render",
      "getDriver",
      "escposDriver",
      "pngDriver",
      "bodyFont",
      "smallFont",
      "validateDeviceProfile",
      "PROFILE_58MM",
      "PROFILE_80MM",
      "createBitmap",
      "checkBitmap",
      "diffBitmaps",
      "drawText",
      "roundTrip",
    ] as const) {
      expect(core[name], name).toBeDefined();
    }
  });

  it("keeps the existing layout and document exports", () => {
    expect(core.layout).toBeDefined();
    expect(core.validate).toBeDefined();
    expect(core.validateProfile).toBeDefined();
  });

  it("exports the public types", () => {
    // A type-only check: this fails to compile if a type is missing.
    const bitmap: Bitmap = core.createBitmap(8, 1);
    const driver: Driver = core.pngDriver;
    const job: Job = { receipts: [bitmap] };
    const device: DeviceProfile = core.PROFILE_58MM;
    const style: TextStyle = core.PLAIN;
    const error: RasterError | undefined = undefined;
    expect([bitmap, driver, job, device, style, error].length).toBe(6);
  });

  it("the Font values are the layout's Font type", () => {
    const font: core.Font = core.bodyFont;
    expect(font.cellWidth).toBe(12);
  });
});
