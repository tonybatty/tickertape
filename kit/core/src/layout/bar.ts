import type { BarPart } from "../types.js";
import type { Metrics, PlacedItem, Row } from "./types.js";

const finite = (value: number): number => (Number.isFinite(value) ? value : 0);

/**
 * The Bar_Layouter: one Row of one font line per bar, all scaled against the
 * largest absolute value of the run. `metrics` is the Available_Width after the
 * run's indent and `x` is the left edge of that width.
 */
export function layoutBarRun(
  bars: readonly Pick<BarPart, "value">[],
  metrics: Metrics,
  x: number,
  lineHeight: number,
): Row[] {
  const values = bars.map((bar) => finite(bar.value));
  const maxAbs = Math.max(0, ...values.map((value) => Math.abs(value)));
  const hasNegative = values.some((value) => value < 0);
  const width = metrics.availableWidth;
  const half = Math.floor(width / 2);
  const span = hasNegative ? half : width;
  const axis = x + (hasNegative ? half : 0);

  return values.map((value) => {
    const length =
      value === 0 || maxAbs === 0 ? 0 : Math.min(span, Math.max(1, Math.round((Math.abs(value) / maxAbs) * span)));
    const item: PlacedItem = {
      kind: "bar",
      x: value < 0 ? axis - length : axis,
      y: 0,
      width: length,
      height: lineHeight,
      value,
    };
    return { height: lineHeight, items: [item], isCut: false };
  });
}
