import { PROFILE_58MM, PROFILE_80MM, type DeviceProfile } from "@tickertape/core";
import { webFail, type Result } from "./transport.js";

// Web_Device_Profiles (browser-printing, Requirement 4): a core DeviceProfile plus a `web` block.

export interface WebSettings {
  paperMm: 58 | 80;
  /**
   * Bytes in one Chunk. 4096 is an estimate until the first real print. The owner can change it
   * after testing with the real printer.
   */
  chunkBytes: number;
  /**
   * Dots of paper the on-screen feed shows each second. 2400 is about 300 mm a second at 8 dots
   * per mm. It is a screen feed speed chosen for a quick feed, not a printer speed, and not the
   * speed of any real printer (Requirement 20).
   */
  feedDotsPerSecond: number;
}

export type WebDeviceProfile = DeviceProfile & { readonly web: WebSettings };

export const PRINT_WIDTHS = [384, 512, 576] as const;
export type PrintWidth = (typeof PRINT_WIDTHS)[number];

/** The MUNBYN ITPP047: 80 mm paper, 576 dots by default (512 is a setting), a full cutter. */
export const MUNBYN_ITPP047: WebDeviceProfile = {
  ...PROFILE_80MM,
  name: "munbyn-itpp047",
  driver: "escpos-raster",
  transport: "usb",
  cutter: "full",
  web: { paperMm: 80, chunkBytes: 4096, feedDotsPerSecond: 2400 },
};

/** A generic 58 mm printer: 384 dots, a full cutter. */
export const GENERIC_58MM: WebDeviceProfile = {
  ...PROFILE_58MM,
  name: "generic-58mm",
  driver: "escpos-raster",
  transport: "usb",
  cutter: "full",
  web: { paperMm: 58, chunkBytes: 4096, feedDotsPerSecond: 2400 },
};

/** A copy with both `paperWidth` and `printHeadWidth` set to `dots`. The core needs them equal here. */
export function withPrintWidth(profile: WebDeviceProfile, dots: number): Result<{ profile: WebDeviceProfile }> {
  if (!(PRINT_WIDTHS as readonly number[]).includes(dots)) {
    return webFail("invalid-print-width", "printWidth must be 384, 512 or 576 dots.", "printWidth");
  }
  return {
    ok: true,
    profile: { ...profile, printer: { ...profile.printer, paperWidth: dots, printHeadWidth: dots } },
  };
}
