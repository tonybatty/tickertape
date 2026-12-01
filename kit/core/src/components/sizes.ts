import type { ComponentContext } from "./types.js";

/** The longest band of near-solid black a piece may draw, in millimetres. */
export const BAND_MM = 20;
/** Width of a tear-off stub: 58 mm paper, in dots. */
export const STUB_DOTS = 384;
/** Width of a short ornament: 24 mm, in dots. */
export const SHORT_ORNAMENT_DOTS = 192;

/** The largest whole number of cells that fits in `BAND_MM`. */
export const bandColumns = (context: ComponentContext): number =>
  Math.floor((BAND_MM * context.dotsPerMm) / context.cellWidth);
export const stubColumns = (context: ComponentContext): number => Math.floor(STUB_DOTS / context.cellWidth);
export const shortColumns = (context: ComponentContext): number =>
  Math.floor(SHORT_ORNAMENT_DOTS / context.cellWidth);
