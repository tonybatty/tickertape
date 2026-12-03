import { setDot, type Bitmap } from "../bitmap.js";

/** A closed polygon as a flat list of x, y, x, y, ... in dots. The last point joins the first. */
export type Contour = readonly number[];

/** Sub-rows per dot row. Across a row the coverage is exact. */
const SUB_ROWS = 4;

/**
 * Sets ink on `target` where the polygons cover at least `coverage` (0 to 1, default 0.5) of a dot.
 * Overlapping and nested contours follow the non-zero winding rule, as in a font. The result is one
 * bit per dot: there is no grey. Dots outside `target` are ignored. Pure and deterministic.
 */
export function fillContours(target: Bitmap, contours: readonly Contour[], coverage = 0.5): void {
  let top = Infinity;
  let bottom = -Infinity;
  let left = Infinity;
  let right = -Infinity;
  for (const contour of contours) {
    for (let i = 0; i + 1 < contour.length; i += 2) {
      left = Math.min(left, contour[i]!);
      right = Math.max(right, contour[i]!);
      top = Math.min(top, contour[i + 1]!);
      bottom = Math.max(bottom, contour[i + 1]!);
    }
  }
  if (!(top <= bottom)) return;
  const firstRow = Math.max(0, Math.floor(top));
  const lastRow = Math.min(target.height - 1, Math.ceil(bottom));
  const firstColumn = Math.max(0, Math.floor(left));
  const lastColumn = Math.min(target.width - 1, Math.ceil(right));
  if (lastRow < firstRow || lastColumn < firstColumn) return;

  const covered = new Float64Array(lastColumn - firstColumn + 1);
  const crossings: { x: number; direction: number }[] = [];
  for (let row = firstRow; row <= lastRow; row++) {
    covered.fill(0);
    for (let sub = 0; sub < SUB_ROWS; sub++) {
      const y = row + (sub + 0.5) / SUB_ROWS;
      crossings.length = 0;
      for (const contour of contours) {
        const count = contour.length / 2;
        for (let i = 0; i < count; i++) {
          const j = (i + 1) % count;
          const y0 = contour[i * 2 + 1]!;
          const y1 = contour[j * 2 + 1]!;
          if (y0 === y1 || (y < y0 && y < y1) || (y >= y0 && y >= y1)) continue;
          const x0 = contour[i * 2]!;
          const x1 = contour[j * 2]!;
          crossings.push({ x: x0 + ((y - y0) * (x1 - x0)) / (y1 - y0), direction: y1 > y0 ? 1 : -1 });
        }
      }
      crossings.sort((a, b) => a.x - b.x);
      let winding = 0;
      for (let k = 0; k + 1 < crossings.length; k++) {
        winding += crossings[k]!.direction;
        if (winding === 0) continue;
        const a = Math.max(crossings[k]!.x, firstColumn);
        const b = Math.min(crossings[k + 1]!.x, lastColumn + 1);
        for (let column = Math.floor(a); column < b; column++) {
          const overlap = Math.min(b, column + 1) - Math.max(a, column);
          if (overlap > 0) covered[column - firstColumn]! += overlap / SUB_ROWS;
        }
      }
    }
    for (let column = firstColumn; column <= lastColumn; column++) {
      if (covered[column - firstColumn]! >= coverage - 1e-9) setDot(target, column, row, true);
    }
  }
}
