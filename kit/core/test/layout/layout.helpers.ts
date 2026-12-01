import fc from "fast-check";
import { layout } from "../../src/layout/layout.js";
import { createContext, layoutParts, rootMetrics } from "../../src/layout/parts.js";
import { validateProfile } from "../../src/layout/profile.js";
import type { LayoutNote, NormalizedProfile, Page, PrinterProfile } from "../../src/layout/types.js";
import type { Part, ReceiptDocument } from "../../src/types.js";
import { makeFont } from "./fonts.js";

/** Whole documents: the shared generator plus the targeted Part generators, so every Part kind turns up. */
import { documentArbitrary, targetedDocumentArbitrary } from "./arbitraries.js";

export const anyDocumentArbitrary: fc.Arbitrary<ReceiptDocument> = fc.oneof(
  documentArbitrary,
  targetedDocumentArbitrary,
) as unknown as fc.Arbitrary<ReceiptDocument>;

export function profileOf(paperWidth: number, extra: Partial<PrinterProfile> = {}): PrinterProfile {
  return { paperWidth, dotsPerMm: 8, cutterMm: 5, bandLimit: 256, printHeadWidth: paperWidth, font: makeFont(), ...extra };
}

export function normalized(profile: PrinterProfile): NormalizedProfile {
  const checked = validateProfile(profile);
  if (!checked.ok) throw new Error(checked.message);
  return checked.profile;
}

export function pageOf(document: ReceiptDocument, profile: PrinterProfile, lengthBudgetMm?: number): Page {
  const result = layout(document, profile, lengthBudgetMm === undefined ? {} : { lengthBudgetMm });
  if (!result.ok) throw new Error(`${result.field}: ${result.message}`);
  return result.page;
}

/** The Rows of a document before assembly, for tests that need Row boundaries. */
export function rowsOf(parts: readonly unknown[], profile: NormalizedProfile) {
  return layoutParts(parts as Part[], "parts", rootMetrics(profile), createContext(profile));
}

export const hasNote = (notes: readonly LayoutNote[], kinds: readonly string[]): boolean =>
  notes.some((note) => kinds.includes(note.kind));
