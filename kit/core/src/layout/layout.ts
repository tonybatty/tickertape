import type { ReceiptDocument } from "../types.js";
import { checkParts } from "./check-parts.js";
import { assemblePage } from "./page.js";
import { createContext, layoutParts, rootMetrics } from "./parts.js";
import { validateProfile } from "./profile.js";
import type { LayoutOptions, LayoutResult, NormalizedProfile, Page, PrinterProfile } from "./types.js";

/** Lays out the Parts once and builds the Page. */
export function layoutOnce(parts: ReceiptDocument["parts"], profile: NormalizedProfile, notes: Page["layoutReport"] = []): Page {
  const result = layoutParts(parts, "parts", rootMetrics(profile), createContext(profile));
  return assemblePage(result.rows, result.spans, profile, [...result.notes, ...notes]);
}

/**
 * Turns a Receipt_Document into a Page for a printer profile. A bad profile or an
 * unknown Part name returns a failure naming the field. Nothing here does I/O or
 * touches its inputs.
 */
export function layout(document: ReceiptDocument, profile: PrinterProfile, _options: LayoutOptions = {}): LayoutResult {
  const checkedProfile = validateProfile(profile);
  if (!checkedProfile.ok) return checkedProfile;
  const checkedParts = checkParts(document);
  if (!checkedParts.ok) return checkedParts;
  return { ok: true, page: layoutOnce(document.parts, checkedProfile.profile) };
}
