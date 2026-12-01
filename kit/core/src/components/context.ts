import { metrics } from "../layout/metrics.js";
import { validateProfile } from "../layout/profile.js";
import type { FieldFailure, PrinterProfile } from "../layout/types.js";
import type { ComponentContext } from "./types.js";

/**
 * Turns a printer profile into the facts a piece needs. Pass the result's `context`
 * as the fifth argument of `expand`, and the same profile to `layout`, so the two agree.
 */
export function contextFor(profile: PrinterProfile): { ok: true; context: ComponentContext } | FieldFailure {
  const checked = validateProfile(profile);
  if (!checked.ok) return checked;
  const { contentWidth, dotsPerMm, font } = checked.profile;
  return {
    ok: true,
    context: {
      contentWidth,
      cellWidth: font.cellWidth,
      lineHeight: font.lineHeight,
      dotsPerMm,
      columns: metrics(contentWidth, font).columns,
    },
  };
}
