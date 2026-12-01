import type { FieldFailure, NormalizedProfile, PrinterProfile } from "./types.js";

const PAPER_WIDTHS: readonly number[] = [384, 512, 576];
const DEFAULT_QR_MODULE_DOTS = 4;

const isPositive = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

const fail = (field: string, message: string): FieldFailure => ({ ok: false, field, message });

/**
 * Checks the printer profile in the design's order and returns the first failure.
 * On success, fills in the defaults (Content_Width, qrModuleDots) and the Placement_Offset.
 */
export function validateProfile(
  profile: PrinterProfile,
): { ok: true; profile: NormalizedProfile } | FieldFailure {
  const { paperWidth, contentWidth, dotsPerMm, cutterMm, bandLimit, printHeadWidth, font, qrModuleDots, partialCut } = profile;

  if (!PAPER_WIDTHS.includes(paperWidth)) {
    return fail("paperWidth", "paperWidth must be 384, 512 or 576 dots.");
  }
  for (const [field, value] of [
    ["dotsPerMm", dotsPerMm],
    ["bandLimit", bandLimit],
    ["printHeadWidth", printHeadWidth],
  ] as const) {
    if (!isPositive(value)) return fail(field, `${field} must be a number above 0.`);
  }
  if (qrModuleDots !== undefined && !(Number.isInteger(qrModuleDots) && qrModuleDots > 0)) {
    return fail("qrModuleDots", "qrModuleDots must be a whole number above 0.");
  }
  if (partialCut !== undefined && typeof partialCut !== "boolean") {
    return fail("partialCut", "partialCut must be true or false.");
  }
  if (typeof cutterMm !== "number" || !Number.isFinite(cutterMm) || cutterMm < 0) {
    return fail("cutterMm", "cutterMm must be a number of 0 or more.");
  }
  if (printHeadWidth < paperWidth) {
    return fail("printHeadWidth", "printHeadWidth must be at least paperWidth.");
  }
  if (contentWidth !== undefined) {
    if (
      typeof contentWidth !== "number" ||
      !Number.isFinite(contentWidth) ||
      contentWidth < font.cellWidth ||
      contentWidth > paperWidth
    ) {
      return fail("contentWidth", "contentWidth must be between one character cell and paperWidth.");
    }
  }

  return {
    ok: true,
    profile: {
      paperWidth,
      contentWidth: contentWidth ?? paperWidth,
      dotsPerMm,
      cutterMm,
      bandLimit,
      printHeadWidth,
      font,
      qrModuleDots: qrModuleDots ?? DEFAULT_QR_MODULE_DOTS,
      partialCut: partialCut ?? false,
      placementOffset: Math.floor((printHeadWidth - paperWidth) / 2),
    },
  };
}
