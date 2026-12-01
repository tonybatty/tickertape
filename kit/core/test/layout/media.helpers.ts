import type { Part } from "../../src/types.js";
import { createContext, layoutParts, rootMetrics } from "../../src/layout/parts.js";
import { validateProfile } from "../../src/layout/profile.js";
import type { NormalizedProfile, PrinterProfile } from "../../src/layout/types.js";

export function normalize(raw: PrinterProfile): NormalizedProfile {
  const checked = validateProfile(raw);
  if (!checked.ok) throw new Error(checked.message);
  return checked.profile;
}

/** Lays out one Part at the top level, no indent. */
export function layOne(part: Record<string, unknown>, profile: NormalizedProfile) {
  return layoutParts([part as unknown as Part], "parts", rootMetrics(profile), createContext(profile));
}

export const imagePart = (
  width: number,
  height: number,
  extra: Record<string, unknown> = {},
): Record<string, unknown> => ({
  name: "image",
  image: { data: "AAAA", width, height, byteSize: 3 },
  ...extra,
});
