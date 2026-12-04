import { validateProfile } from "../layout/profile.js";
import type { NormalizedProfile, PrinterProfile } from "../layout/types.js";
import { fail, type Result } from "./error.js";
import { bodyFont } from "./fonts/faces.js";

// The Device_Profile (raster-encoding, Requirement 8): plain data that says which Driver and
// Transport to use and how. It holds no behaviour. Nothing here resolves a Transport name.

export type DriverId = "escpos-raster" | "png";
export type CutterMode = "full" | "partial" | "none";

export interface DeviceProfile {
  name: string;
  /** The layout's own printer profile, unchanged. */
  printer: PrinterProfile;
  driver: DriverId;
  /** A name only. Nothing in this spec resolves it. */
  transport?: string;
  cutter: CutterMode;
  escpos?: {
    /** Most rows in one Band. Default 255. */
    bandRows?: number;
    /** Paper fed after the Tear_Line when there is no cutter. Default 10. */
    tearFeedMm?: number;
    /** The printer's own bytes that switch the cash drawer pulse off. Default none. */
    drawerOff?: readonly number[];
    /** Blank paper fed before the first row of each receipt. Default 0. A real printer takes 5 (real-paper, Requirement 1). */
    headFeedMm?: number;
    /** Paper fed before the cut, so the cut lands below the last row. Default 0. A real printer takes 20 (real-paper, Requirement 2). */
    tailFeedMm?: number;
  };
}

export interface NormalizedDeviceProfile {
  name: string;
  printer: NormalizedProfile;
  driver: DriverId;
  transport?: string;
  cutter: CutterMode;
  escpos: { bandRows: number; tearFeedMm: number; drawerOff: readonly number[]; headFeedMm: number; tailFeedMm: number };
}

export const DEFAULT_BAND_ROWS = 255;
export const DEFAULT_TEAR_FEED_MM = 10;
const MAX_BAND_ROWS = 65535;

const DRIVERS: readonly string[] = ["escpos-raster", "png"];
const CUTTERS: readonly string[] = ["full", "partial", "none"];

const bad = (field: string, message: string) => fail("invalid-device-profile", message, { field });

/** Checks fields in a fixed order and returns the first failure by field name, or the profile with defaults. */
export function validateDeviceProfile(profile: DeviceProfile): Result<{ profile: NormalizedDeviceProfile }> {
  if (typeof profile !== "object" || profile === null) return bad("profile", "The device profile is not an object.");
  if (typeof profile.name !== "string" || profile.name.length === 0) return bad("name", "name must be a non-empty string.");

  const printer = validateProfile(profile.printer);
  if (!printer.ok) return bad(`printer.${printer.field}`, `printer.${printer.field}: ${printer.message}`);

  if (!DRIVERS.includes(profile.driver as string)) return bad("driver", 'driver must be "escpos-raster" or "png".');
  if (profile.transport !== undefined && (typeof profile.transport !== "string" || profile.transport.length === 0)) {
    return bad("transport", "transport must be a non-empty name.");
  }
  if (!CUTTERS.includes(profile.cutter as string)) return bad("cutter", 'cutter must be "full", "partial" or "none".');

  if (profile.printer.partialCut === true && profile.cutter === "none") {
    return bad(
      "printer.partialCut",
      'The printer has no cutter, so it cannot make a partial cut. Set cutter to "partial" or "full", or remove partialCut.',
    );
  }

  const { bandRows, tearFeedMm, drawerOff, headFeedMm, tailFeedMm } = profile.escpos ?? {};
  if (bandRows !== undefined && !(Number.isInteger(bandRows) && bandRows >= 1 && bandRows <= MAX_BAND_ROWS)) {
    return bad("escpos.bandRows", `escpos.bandRows must be a whole number from 1 to ${MAX_BAND_ROWS}.`);
  }
  if (tearFeedMm !== undefined && !(typeof tearFeedMm === "number" && Number.isFinite(tearFeedMm) && tearFeedMm >= 0)) {
    return bad("escpos.tearFeedMm", "escpos.tearFeedMm must be a number of 0 or more.");
  }
  for (const [field, value] of [["headFeedMm", headFeedMm], ["tailFeedMm", tailFeedMm]] as const) {
    if (value !== undefined && !(typeof value === "number" && Number.isFinite(value) && value >= 0)) {
      return bad(`escpos.${field}`, `escpos.${field} must be a number of 0 or more.`);
    }
  }
  if (
    drawerOff !== undefined &&
    !(Array.isArray(drawerOff) && drawerOff.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255))
  ) {
    return bad("escpos.drawerOff", "escpos.drawerOff must be a list of whole numbers from 0 to 255.");
  }

  const normalized: NormalizedDeviceProfile = {
    name: profile.name,
    printer:
      profile.cutter === "partial" && profile.printer.partialCut === undefined
        ? { ...printer.profile, partialCut: true }
        : printer.profile,
    driver: profile.driver,
    cutter: profile.cutter,
    escpos: {
      bandRows: bandRows ?? DEFAULT_BAND_ROWS,
      tearFeedMm: tearFeedMm ?? DEFAULT_TEAR_FEED_MM,
      drawerOff: drawerOff === undefined ? [] : [...drawerOff],
      headFeedMm: headFeedMm ?? 0,
      tailFeedMm: tailFeedMm ?? 0,
    },
  };
  if (profile.transport !== undefined) normalized.transport = profile.transport;
  return { ok: true, profile: normalized };
}

/** 58 mm paper: 384 dots, 8 dots per mm, the body face, a full cutter. */
export const PROFILE_58MM: DeviceProfile = {
  name: "58mm",
  printer: { paperWidth: 384, dotsPerMm: 8, cutterMm: 5, bandLimit: 255, printHeadWidth: 384, font: bodyFont },
  driver: "png",
  cutter: "full",
};

/** 80 mm paper: 576 dots, 8 dots per mm, the body face, a full cutter. */
export const PROFILE_80MM: DeviceProfile = {
  name: "80mm",
  printer: { paperWidth: 576, dotsPerMm: 8, cutterMm: 5, bandLimit: 255, printHeadWidth: 576, font: bodyFont },
  driver: "png",
  cutter: "full",
};
