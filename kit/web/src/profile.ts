import { PROFILE_58MM, PROFILE_80MM, type DeviceProfile } from "@tickertape/core";
import { webFail, type Result } from "./transport.js";

// Web_Device_Profiles (browser-printing, Requirement 4): a core DeviceProfile plus a `web` block.

/**
 * The pace of the feed on screen, in dots a second: 400 is 50 mm a second at 8 dots a millimetre, so a full Morning
 * Paper (35 cm, 2,800 dots) takes 7 seconds and a camera sees it come out (press-feeding, Requirement 1).
 */
export const PRESS_FEED_DOTS_PER_SECOND = 400;

/** The most seconds a long receipt takes. Past it the feed goes faster, so a 1,250 word story does not take half a minute. */
export const PRESS_FEED_LONGEST_SECONDS = 12;

export interface WebSettings {
  paperMm: 58 | 80;
  /**
   * Bytes in one Chunk. 4096 is an estimate until the first real print. The owner can change it
   * after testing with the real printer.
   */
  chunkBytes: number;
  /**
   * Dots of paper the on-screen feed shows each second. Both profiles take PRESS_FEED_DOTS_PER_SECOND.
   * It is a screen feed speed, not the speed of any real printer (browser-printing, Requirement 20).
   */
  feedDotsPerSecond: number;
}

export type WebDeviceProfile = DeviceProfile & { readonly web: WebSettings };

export const PRINT_WIDTHS = [384, 512, 576] as const;
export type PrintWidth = (typeof PRINT_WIDTHS)[number];

/**
 * The knife of the MUNBYN sits about 15 mm above the print head, so the last lines of a receipt were cut off and came out at
 * the top of the next print. 5 mm of blank paper starts each receipt, and 30 mm is fed before the cut, so the last printed line clears the knife (specs real-paper, feed-30).
 */
const REAL_PAPER_FEEDS = { headFeedMm: 5, tailFeedMm: 30 } as const;

/** The MUNBYN ITPP047: 80 mm paper, 576 dots by default (512 is a setting), a full cutter. */
export const MUNBYN_ITPP047: WebDeviceProfile = {
  ...PROFILE_80MM,
  name: "munbyn-itpp047",
  driver: "escpos-raster",
  transport: "usb",
  cutter: "full",
  escpos: REAL_PAPER_FEEDS,
  web: { paperMm: 80, chunkBytes: 4096, feedDotsPerSecond: PRESS_FEED_DOTS_PER_SECOND },
};

/** A generic 58 mm printer: 384 dots, a full cutter. */
export const GENERIC_58MM: WebDeviceProfile = {
  ...PROFILE_58MM,
  name: "generic-58mm",
  driver: "escpos-raster",
  transport: "usb",
  cutter: "full",
  escpos: REAL_PAPER_FEEDS,
  web: { paperMm: 58, chunkBytes: 4096, feedDotsPerSecond: PRESS_FEED_DOTS_PER_SECOND },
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
