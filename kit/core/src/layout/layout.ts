import type { ReceiptDocument } from "../types.js";
import { reduce } from "./budget.js";
import { checkParts } from "./check-parts.js";
import { assemblePage } from "./page.js";
import { createContext, layoutParts, rootMetrics } from "./parts.js";
import { validateProfile } from "./profile.js";
import type { LayoutNote, LayoutOptions, LayoutResult, NormalizedProfile, Page, PrinterProfile } from "./types.js";

/** Lays out the Parts once and builds the Page. `extra` notes come last in the report. */
export function layoutOnce(parts: ReceiptDocument["parts"], profile: NormalizedProfile, extra: readonly LayoutNote[] = []): Page {
  const result = layoutParts(parts, "parts", rootMetrics(profile), createContext(profile));
  return assemblePage(result.rows, result.spans, profile, [...result.notes, ...extra]);
}

/**
 * Turns a Receipt_Document into a Page for a printer profile. A bad profile or an
 * unknown Part name returns a failure naming the field. Nothing here does I/O or
 * touches its inputs.
 *
 * With a `lengthBudgetMm` that the first layout exceeds, the least important Parts
 * are replaced by their Variants or removed until the Page fits.
 */
export function layout(document: ReceiptDocument, profile: PrinterProfile, options: LayoutOptions = {}): LayoutResult {
  const checkedProfile = validateProfile(profile);
  if (!checkedProfile.ok) return checkedProfile;
  const normal = checkedProfile.profile;
  const checkedParts = checkParts(document, normal);
  if (!checkedParts.ok) return checkedParts;

  const first = layoutOnce(document.parts, normal);
  const budget = options.lengthBudgetMm;
  if (budget === undefined || first.totalLengthMm <= budget) return { ok: true, page: first };

  const reduced = reduce(document.parts, (parts) => layoutOnce(parts, normal).totalLengthMm <= budget);
  // The notes of the reduction come first, in the order the steps ran.
  const page = layoutOnce(reduced.parts, normal);
  return { ok: true, page: { ...page, layoutReport: [...reduced.notes, ...page.layoutReport] } };
}
