import type { Treatment } from "./picture-plate.js";

/**
 * Plates that were muddy at 58 mm, and what `pnpm stories:pictures` does to each of them at that width only. The 80 mm
 * plates are made without any of this. Every story not listed here is made the plain way at both widths.
 * See `records/2026-12-03-polish.md`, Group 4, for the reason for each.
 */
export const PLATE_TREATMENTS_58: Record<string, Treatment> = {
  "aesop-the-boys-and-the-frogs": { crop: { left: 0.07, top: 0.08, right: 0.07, bottom: 0.08 }, sharpen: 2 },
  "grimm-mr-korbes": { sharpen: 3 },
  "bierce-the-other-lodgers": { crop: { left: 0.14, top: 0.2, right: 0.14, bottom: 0.2 } },
  "poe-shadow-a-parable": { sharpen: 1, lighten: 2 },
};
