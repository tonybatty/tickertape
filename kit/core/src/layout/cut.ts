import type { NormalizedProfile, Row } from "./types.js";

/** Height of a Tear_Row in dots. Equal to `TEAR_LINE_ROWS` in raster, which layout must not import. */
export const TEAR_ROW_DOTS = 8;

/**
 * The Cut_Layouter. A full or partial cut is one feed Row across the whole Content_Width. A tear is
 * one Tear_Row of dashes, with no feed. It takes no indent and no metrics, so an enclosing group or
 * list item cannot narrow it.
 */
export function layoutCut(profile: NormalizedProfile, style: "full" | "partial" | "tear" = "full"): Row {
  if (style === "tear") {
    return {
      height: TEAR_ROW_DOTS,
      isCut: false,
      items: [{ kind: "cut", cutStyle: "tear", x: 0, y: 0, width: profile.contentWidth, height: TEAR_ROW_DOTS }],
    };
  }
  const height = Math.round(profile.cutterMm * profile.dotsPerMm);
  const item = { kind: "cut" as const, x: 0, y: 0, width: profile.contentWidth, height };
  return { height, isCut: true, items: [style === "partial" ? { ...item, cutStyle: "partial" as const } : item] };
}
