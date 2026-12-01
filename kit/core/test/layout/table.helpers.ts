import { createContext, layoutParts, rootMetrics } from "../../src/layout/parts.js";
import { validateProfile } from "../../src/layout/profile.js";
import type { NormalizedProfile, PrinterProfile, Row } from "../../src/layout/types.js";
import type { Part } from "../../src/types.js";

export function normalize(raw: PrinterProfile): NormalizedProfile {
  const checked = validateProfile(raw);
  if (!checked.ok) throw new Error(checked.message);
  return checked.profile;
}

export function layTable(table: unknown, profile: NormalizedProfile) {
  return layoutParts([table as Part], "parts", rootMetrics(profile), createContext(profile));
}

/** The text of one Row: its items joined, with gaps filled by spaces. */
export function rowText(row: Row, cellWidth: number): string {
  const items = [...row.items].sort((a, b) => a.x - b.x);
  let out = "";
  let at = items[0]?.x ?? 0;
  for (const item of items) {
    out += " ".repeat(Math.max(0, Math.round((item.x - at) / cellWidth))) + (item.text ?? "");
    at = item.x + item.width;
  }
  return out;
}

export const run = (text: string, bold = false) => [{ text, bold }];
