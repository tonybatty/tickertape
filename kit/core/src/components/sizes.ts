import { metrics } from "../layout/metrics.js";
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
/** Size-2 cells across a stub, worked out by `metrics` with a scale of 2 (stub-additions, Requirement 6.3). */
export const bigStubColumns = (context: ComponentContext): number => metrics(STUB_DOTS, fontOf(context), 2).columns;

/** `ComponentContext` has no Font, and `metrics` reads only the cell width, so this small value is enough. */
const fontOf = (context: ComponentContext) => ({ characters: new Set<string>(), cellWidth: context.cellWidth, lineHeight: context.lineHeight });
export const stubColumns = (context: ComponentContext): number => metrics(STUB_DOTS, fontOf(context)).columns;
export const shortColumns = (context: ComponentContext): number =>
  Math.floor(SHORT_ORNAMENT_DOTS / context.cellWidth);
