import type { Bitmap } from "@tickertape/core";
import type { Surface } from "../src/index.js";

/** A Surface that records every call, holds each Tile and its visible rows, and joins them. */
export interface MemorySurface extends Surface {
  readonly calls: string[];
  readonly begins: { widthDots: number; marginLeftDots: number; marginRightDots: number }[];
  detachCount(): number;
  /** The visible rows of every Tile added up. */
  totalVisibleRows(): number;
  /** The row count of each Tile held, in order. */
  tileHeights(): number[];
  /** The Tiles in order, each cut to its visible rows. */
  joined(): Bitmap;
  /** The rows of the last `reveal` call, or undefined when there was none. */
  revealed(): number | undefined;
  /** Called after each `paintTile` has been recorded. */
  onPaint: (() => void) | undefined;
}

export function createMemorySurface(): MemorySurface {
  const tiles = new Map<number, { tile: Bitmap; visible: number }>();
  const calls: string[] = [];
  const begins: MemorySurface["begins"] = [];
  let detaches = 0;
  let width = 0;
  let revealed: number | undefined;

  const surface: MemorySurface = {
    calls,
    begins,
    onPaint: undefined,
    begin(info) {
      calls.push("begin");
      begins.push(info);
      width = info.widthDots;
    },
    paintTile(index, tile, visibleRows) {
      calls.push(`paint ${index} ${visibleRows}`);
      tiles.set(index, { tile, visible: visibleRows });
      surface.onPaint?.();
    },
    reveal(rows) {
      calls.push(`reveal ${rows}`);
      revealed = rows;
    },
    revealed: () => revealed,
    detach() {
      calls.push("detach");
      detaches++;
    },
    clear() {
      calls.push("clear");
      revealed = undefined;
      tiles.clear();
    },
    trim(count) {
      calls.push(`trim ${count}`);
      for (const index of [...tiles.keys()]) if (index >= count) tiles.delete(index);
    },
    detachCount: () => detaches,
    tileHeights: () => [...tiles.keys()].sort((a, b) => a - b).map((index) => tiles.get(index)!.tile.height),
    totalVisibleRows() {
      let rows = 0;
      for (const { visible } of tiles.values()) rows += visible;
      return rows;
    },
    joined() {
      const stride = Math.ceil(width / 8);
      const parts: Uint8Array[] = [];
      let rows = 0;
      for (const index of [...tiles.keys()].sort((a, b) => a - b)) {
        const { tile, visible } = tiles.get(index)!;
        parts.push(tile.data.subarray(0, visible * stride));
        rows += visible;
      }
      const data = new Uint8Array(rows * stride);
      let at = 0;
      for (const part of parts) {
        data.set(part, at);
        at += part.length;
      }
      return { width, height: rows, data };
    },
  };
  return surface;
}
