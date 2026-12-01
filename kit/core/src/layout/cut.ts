import type { NormalizedProfile, Row } from "./types.js";

/**
 * The Cut_Layouter: one feed Row across the whole Content_Width. It takes no
 * indent and no metrics, so an enclosing group or list item cannot narrow it.
 */
export function layoutCut(profile: NormalizedProfile): Row {
  const height = Math.round(profile.cutterMm * profile.dotsPerMm);
  return {
    height,
    isCut: true,
    items: [{ kind: "cut", x: 0, y: 0, width: profile.contentWidth, height }],
  };
}
